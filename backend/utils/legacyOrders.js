export function normalizeLegacyPhone(value) {
  if (typeof value === "number" && Number.isSafeInteger(value)) value=String(value);
  if (typeof value !== "string" || value.length>40 || !/^\+?[0-9 ()-]+$/.test(value.trim())) return null;
  const raw=value.trim(), digits=raw.replace(/\D/g,"");
  if (/^\d{10}$/.test(digits) && !raw.startsWith("+")) return digits;
  if (/^91\d{10}$/.test(digits)) return digits.slice(2);
  if (!raw.startsWith("+") && /^0\d{10}$/.test(digits)) return digits.slice(1);
  return null;
}
export function uniqueOrder(docs) {
  const unique=new Map(docs.filter(d=>d.exists).map(d=>[d.id,d]));
  if(unique.size>1) throw new Error("Ambiguous order identity");
  return unique.values().next().value || null;
}
export function existingPaidOrder(data,id,pid,amount) {
  return data.paymentStatus==="PAID" && data.razorpayOrderId===id &&
    data.razorpayPaymentId===pid && typeof data.totalAmount==="number" &&
    Math.round(data.totalAmount*100)===amount;
}
export function validOrderReference(id) {
  return typeof id==="string" && /^[A-Za-z0-9_-]{1,128}$/.test(id);
}
export async function findOrder(db,id) {
  const col=db.collection("orders");
  const [direct,legacy]=await Promise.all([col.doc(id).get(),col.where("razorpayOrderId","==",id).limit(2).get()]);
  return uniqueOrder([direct,...legacy.docs]);
}
