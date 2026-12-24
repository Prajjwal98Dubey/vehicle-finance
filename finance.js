function quote(price,down,months,rate,fees){
 if(![price,down,months,rate,fees].every(Number.isFinite)||price<=0||down<0||down>price||!Number.isInteger(months)||months<1||rate<0||fees<0)throw RangeError('Invalid loan details')
 const principal=price-down,r=rate/1200
 if(principal===0)return {principal,emi:0,interest:0,total:price+fees}
 const emi=r?principal*r/-Math.expm1(-months*Math.log1p(r)):principal/months
 const interest=r?Math.max(0,emi*months-principal):0
 return {principal,emi,interest,total:price+fees+interest}
}
if(typeof module!=='undefined')module.exports=quote
