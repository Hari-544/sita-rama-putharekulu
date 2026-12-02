export function rateLimit({limit,windowMs=60000,maxKeys=10000,now=Date.now}) {
  const buckets = new Map();
  return (req,res,next)=>{
    const time=now();
    for(const [key,bucket] of buckets) if(bucket.until<=time) buckets.delete(key);
    const key=req.ip || "unknown";
    let bucket=buckets.get(key);
    if(!bucket) {
      if(buckets.size>=maxKeys) return res.status(429).json({message:"Too many requests. Try again later."});
      bucket={count:0,until:time+windowMs}; buckets.set(key,bucket);
    }
    if(++bucket.count>limit) {
      res.setHeader("Retry-After",String(Math.ceil((bucket.until-time)/1000)));
      return res.status(429).json({message:"Too many requests. Try again later."});
    }
    next();
  };
}
