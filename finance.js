function quote(price,down,months,rate){
 if(![price,down,months,rate].every(Number.isFinite)||price<=0||down<0||down>price||!Number.isInteger(months)||months<1||rate<0)throw RangeError('Invalid loan details')
 const principal=price-down,r=rate/1200
 if(principal===0)return {principal,emi:0,interest:0,total:price}
 const emi=r?principal*r/-Math.expm1(-months*Math.log1p(r)):principal/months
 const interest=r?Math.max(0,emi*months-principal):0
 return {principal,emi,interest,total:price+interest}
}
if(typeof module!=='undefined')module.exports=quote
