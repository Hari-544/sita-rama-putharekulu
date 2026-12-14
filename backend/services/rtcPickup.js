export const RTC_PICKUP_STATES = Object.freeze(["Andhra Pradesh", "Telangana"]);

export const RTC_PICKUP_ROUTE = Object.freeze({
  method: "rtc-pickup",
  id: "ravulapalem-bhimavaram",
  city: "Bhimavaram",
  state: "Andhra Pradesh",
  origin: "Ravulapalem RTC bus stand",
  destination: "Bhimavaram RTC parcel counter",
});

// These are test destinations, not a statement of merchant or carrier coverage.
const ap = "Andhra Pradesh", tg = "Telangana";
const areas = [
  ["vijayawada","Vijayawada",ap,"Bezawada PNBS",true],
  ["visakhapatnam","Visakhapatnam",ap,"Vizag",true],
  ["guntur","Guntur",ap,"",true],
  ["tirupati","Tirupati",ap,"Tirupathi",true],
  ["rajamahendravaram","Rajamahendravaram",ap,"Rajahmundry",true],
  ["hyderabad","Hyderabad",tg,"MGBS Mahatma Gandhi Bus Station",true],
  ["secunderabad","Secunderabad",tg,"JBS Jubilee Bus Station",true],
  ["warangal","Warangal",tg,"",true],
  ["amalapuram","Amalapuram",ap,"Konaseema",false],
  ["ambajipeta","Ambajipeta",ap,"Konaseema",false],
  ["mummidivaram","Mummidivaram",ap,"Konaseema",false],
  ["akividu","Akividu",ap,"Akiveedu",false],
  ["eluru","Eluru",ap,"",false],
  ["bhimadolu","Bhimadolu",ap,"Eluru",false],
  ["dwarakatirumala","Dwaraka Tirumala",ap,"Eluru",false],
  ["karimnagar","Karimnagar",tg,"",false],
  ["khammam","Khammam",tg,"",false],
  ["mahbubnagar","Mahbubnagar",tg,"Mahabubnagar",false],
  ["nalgonda","Nalgonda",tg,"",false],
  ["nizamabad","Nizamabad",tg,"",false],
  ["adilabad","Adilabad",tg,"",false],
  ["medak","Medak",tg,"",false],
];
export const RTC_PICKUP_ROUTES = Object.freeze([
  Object.freeze({...RTC_PICKUP_ROUTE,aliases:"OBS",featured:true}),
  ...areas.map(([slug,city,state,aliases,featured]) => Object.freeze({
    method:RTC_PICKUP_ROUTE.method,id:"ravulapalem-"+slug,origin:RTC_PICKUP_ROUTE.origin,city,state,
    destination:city+" RTC pickup area",aliases,featured,
  })),
]);
const byId = new Map(RTC_PICKUP_ROUTES.map(route => [route.id,route]));
export function getPickupRoute(id) {
  const route = byId.get(id);
  if (!route) return null;
  const {method,origin,city,state,destination} = route;
  return {method,id,origin,city,state,destination};
}
function normalize(value) {
  return value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
export function searchPickupRoutes(query,state = "") {
  const words = normalize(query).split(" ").filter(Boolean);
  return RTC_PICKUP_ROUTES.filter(route => {
    if (state && state !== route.state) return false;
    const text = normalize([route.city,route.state,route.destination,route.aliases].join(" "));
    return words.every(word => text.includes(word));
  });
}
export function pickupForOrder(order) {
  const saved = order?.pickup;
  if (saved?.method !== "rtc-pickup" ||
      ![saved.id,saved.origin,saved.destination].every(value => typeof value === "string" && value)) return null;
  // Preserve the destination saved when a historical order was placed.
  return {
    method:saved.method,id:saved.id,origin:saved.origin,destination:saved.destination,
    city:typeof saved.city === "string" ? saved.city : (getPickupRoute(saved.id)?.city || ""),
    state:typeof saved.state === "string" ? saved.state : "",
  };
}

export function fulfillmentStatus(status, pickup) {
  if (!pickup) return status;
  if (status === "Shipped") return pickup.city ? "Dispatched to " + pickup.city : "Dispatched";
  if (status === "Delivered") return "Collected";
  return status;
}
