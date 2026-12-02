export function validateCustomer(input) {
  const fields = {name:100,email:254,phone:20,address:500,pincode:6};
  const c = {};
  for (const [key,max] of Object.entries(fields)) {
    if (typeof input?.[key] !== "string" || !input[key].trim() || input[key].trim().length > max) throw new Error("Invalid delivery details");
    c[key] = input[key].trim();
  }
  if(c.name.length < 2 || c.address.length < 10) throw new Error("Invalid delivery details");
  if (!/^[6-9][0-9]{9}$/.test(c.phone) || !/^[1-9][0-9]{5}$/.test(c.pincode) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) throw new Error("Invalid contact details");
  return {customerName:c.name,customerEmail:c.email,phone:c.phone,address:c.address,pincode:c.pincode};
}
