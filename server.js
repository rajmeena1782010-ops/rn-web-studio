require("dotenv").config();
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Razorpay = require("razorpay");

const app = express();
const DB_FILE = path.join(__dirname, "data.json");
const seed = { users: [], orders: [] };
function readDB(){ try { return JSON.parse(fs.readFileSync(DB_FILE,"utf8")); } catch { return structuredClone(seed); } }
function writeDB(db){ fs.writeFileSync(DB_FILE, JSON.stringify(db,null,2)); }
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(session({
  secret: process.env.SESSION_SECRET || "dev-only-change-this-secret",
  resave: false, saveUninitialized: false,
  cookie: { httpOnly:true, sameSite:"lax", secure: process.env.NODE_ENV === "production", maxAge: 7*24*60*60*1000 }
}));
app.use(express.static(path.join(__dirname,"public")));

const plans = {
  starter: {name:"Starter Website", amount:499900, label:"₹4,999"},
  business: {name:"Business Website", amount:999900, label:"₹9,999"},
  ecommerce: {name:"E-commerce Website", amount:1999900, label:"₹19,999"}
};
const adminEmail = (process.env.ADMIN_EMAIL || "admin@rnwebstudio.in").toLowerCase();
function isAdmin(req,res,next){ if(req.session.user?.email === adminEmail) return next(); return res.status(403).json({error:"Admin access required"}); }
function requireAuth(req,res,next){ if(req.session.user) return next(); return res.status(401).json({error:"Please login first"}); }

app.get("/api/me",(req,res)=>res.json({user:req.session.user||null, admin:req.session.user?.email===adminEmail}));
app.post("/api/signup", async (req,res)=>{
  const {name,email,password}=req.body||{};
  if(!name || !email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length<8) return res.status(400).json({error:"Enter a name, valid email and password (at least 8 characters)."});
  const db=readDB(), normalized=email.toLowerCase().trim();
  if(db.users.some(u=>u.email===normalized)) return res.status(409).json({error:"An account with this email already exists."});
  const user={id:crypto.randomUUID(),name:name.trim(),email:normalized,password:await bcrypt.hash(password,12),createdAt:new Date().toISOString()};
  db.users.push(user); writeDB(db); req.session.user={id:user.id,name:user.name,email:user.email};
  res.json({ok:true,user:req.session.user});
});
app.post("/api/login", async (req,res)=>{
  const {email,password}=req.body||{}, normalized=(email||"").toLowerCase().trim(), db=readDB();
  let user=db.users.find(u=>u.email===normalized);
  if(normalized===adminEmail && process.env.ADMIN_PASSWORD && password===process.env.ADMIN_PASSWORD){
    req.session.user={id:"admin",name:"RN Admin",email:adminEmail}; return res.json({ok:true,user:req.session.user});
  }
  if(!user || !(await bcrypt.compare(password||"",user.password))) return res.status(401).json({error:"Incorrect email or password."});
  req.session.user={id:user.id,name:user.name,email:user.email}; res.json({ok:true,user:req.session.user});
});
app.post("/api/logout",(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.post("/api/orders",requireAuth,(req,res)=>{
  const {plan,details}=req.body||{};
  if(!plans[plan]) return res.status(400).json({error:"Choose a valid package."});
  if(!details || details.trim().length<10) return res.status(400).json({error:"Please describe your website requirements (at least 10 characters)."});
  const db=readDB(), order={id:crypto.randomUUID(),userId:req.session.user.id,name:req.session.user.name,email:req.session.user.email,plan,planName:plans[plan].name,amount:plans[plan].amount,status:"Pending payment",details:details.trim(),createdAt:new Date().toISOString()};
  db.orders.unshift(order); writeDB(db); res.json({ok:true,orderId:order.id});
});
app.post("/api/payment/create",requireAuth,async(req,res)=>{
  const {orderId}=req.body||{}, db=readDB(), order=db.orders.find(o=>o.id===orderId && o.userId===req.session.user.id);
  if(!order) return res.status(404).json({error:"Order not found."});
  if(!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return res.status(503).json({error:"Online payment is not configured yet. Please contact RN Web Studio to complete your order."});
  try{
    const razorpay=new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});
    const rpOrder=await razorpay.orders.create({amount:order.amount,currency:"INR",receipt:order.id});
    res.json({key:process.env.RAZORPAY_KEY_ID,razorpayOrderId:rpOrder.id,amount:rpOrder.amount,currency:rpOrder.currency,brand:"RN Web Studio",customer:{name:order.name,email:order.email},orderId});
  }catch(e){res.status(500).json({error:"Could not start payment. Try again later."});}
});
app.post("/api/payment/verify",requireAuth,(req,res)=>{
  const {orderId,razorpay_order_id,razorpay_payment_id,razorpay_signature}=req.body||{};
  const expected=crypto.createHmac("sha256",process.env.RAZORPAY_KEY_SECRET||"").update(razorpay_order_id+"|"+razorpay_payment_id).digest("hex");
  if(!process.env.RAZORPAY_KEY_SECRET || expected!==razorpay_signature) return res.status(400).json({error:"Payment verification failed."});
  const db=readDB(), order=db.orders.find(o=>o.id===orderId && o.userId===req.session.user.id);
  if(!order) return res.status(404).json({error:"Order not found."});
  order.status="Paid"; order.paymentId=razorpay_payment_id; order.paidAt=new Date().toISOString(); writeDB(db);
  res.json({ok:true});
});
app.get("/api/my-orders",requireAuth,(req,res)=>res.json(readDB().orders.filter(o=>o.userId===req.session.user.id)));
app.get("/api/admin/overview",isAdmin,(req,res)=>{const db=readDB();res.json({users:db.users.map(({password,...u})=>u),orders:db.orders,stats:{users:db.users.length,orders:db.orders.length,paid:db.orders.filter(o=>o.status==="Paid").length}});});
app.patch("/api/admin/orders/:id",isAdmin,(req,res)=>{
  const db=readDB(), order=db.orders.find(o=>o.id===req.params.id);
  if(!order)return res.status(404).json({error:"Order not found."});
  const allowed=["Pending payment","In progress","Completed","Cancelled"];
  if(!allowed.includes(req.body.status))return res.status(400).json({error:"Invalid status."});
  order.status=req.body.status;writeDB(db);res.json({ok:true});
});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
const port=process.env.PORT||3000;
app.listen(port,"0.0.0.0",()=>console.log(`RN Web Studio running on ${port}`));
