const test=require('node:test'),assert=require('node:assert/strict'),quote=require('./finance')
test('monthly amortization',()=>{
 const q=quote(120000,20000,12,12)
 assert.equal(q.emi.toFixed(2),'8884.88')
 assert.equal(q.total.toFixed(2),'126618.55')
})
test('cash',()=>assert.equal(quote(100,100,12,9).total,100))
test('zero interest',()=>assert.equal(quote(120,20,10,0).emi,10))
test('invalid deposit',()=>assert.throws(()=>quote(10,11,12,9),RangeError))
test('monthly payments clear the balance and totals equal down payment plus all EMIs',()=>{
 for(const [price,down,months,rate] of [
  [350000,70000,36,9],
  [152839.75,3234.12,47,8.35],
  [10000,0,1,60],
  [450000,0,120,0.01],
  [120,20,3,0],
  [100,100,60,9]
 ]){
  const q=quote(price,down,months,rate)
  let balance=price-down,interest=0
  for(let i=0;i<months;i++){
   const charge=balance*rate/1200
   interest+=charge
   balance+=charge-q.emi
  }
  assert.ok(Math.abs(balance)<1e-6)
  assert.ok(Math.abs(interest-q.interest)<1e-6)
  assert.ok(Math.abs(q.total-(down+months*q.emi))<1e-6)
 }
})
