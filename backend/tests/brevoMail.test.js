import test from "node:test";
import assert from "node:assert/strict";
import {sendEmail,escapeHtml} from "../utils/brevoMail.js";
const env={BREVO_API_KEY:"test-key",BREVO_SENDER_EMAIL:"sender@example.com"};
const mail={to:"customer@example.com",subject:"Order",html:"<p>Confirmed</p>"};
test("Brevo sends authenticated HTTPS request",async()=>{
 const result=await sendEmail(mail,{env,fetchImpl:async(url,options)=>{
  assert.equal(url,"https://api.brevo.com/v3/smtp/email");
  assert.equal(options.headers["api-key"],"test-key");
  assert.equal(JSON.parse(options.body).to[0].email,mail.to);
  assert.ok(options.signal);
  return {ok:true,json:async()=>({messageId:"test-id"})};
 }});
 assert.equal(result.messageId,"test-id");
});
test("Brevo rejects missing configuration",async()=>assert.rejects(sendEmail(mail,{env:{}}),/Missing Brevo/));
test("Brevo rejects provider errors",async()=>assert.rejects(sendEmail(mail,{env,fetchImpl:async()=>({ok:false,status:401})}),/HTTP 401/));
test("Brevo handles connection failures",async()=>assert.rejects(sendEmail(mail,{env,fetchImpl:async()=>{throw new Error("timeout")}}),/timed out/));
test("Email HTML escapes customer input",()=>assert.equal(escapeHtml("<b>&"),"&lt;b&gt;&amp;"));
