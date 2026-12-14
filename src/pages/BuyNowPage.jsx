import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
export default function BuyNowPage() {
 const {id}=useParams();
 const navigate=useNavigate();
 const [error,setError]=useState("");
 useEffect(()=>{
   let active=true;
   async function open(){
     try {
       const snapshot=await getDoc(doc(db,"products",id));
       if(!snapshot.exists() || snapshot.data().stock!==true) throw new Error("Product unavailable");
       if(!active) return;
       const product={...snapshot.data(),id:snapshot.id,quantity:1};
       navigate("/checkout",{replace:true,state:{buyNow:product}});
     } catch { if(active) setError("Product unavailable. Please return to the store."); }
   }
   open();
   return ()=>{active=false;};
 },[id,navigate]);
 return <main className="min-h-screen flex items-center justify-center"><div role="status">{error || "Opening secure checkout…"} <Link to="/">Return to store</Link></div></main>;
}
