import {useEffect,useState} from 'react'
const noise='#$%&@01<>[]{}*+=?'
export default function Decrypt({text}){
  const [out,set]=useState(text)
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    let n=0
    const t=setInterval(()=>{n+=.35;set([...text].map((c,i)=>i<n||c===' '?c:noise[Math.random()*noise.length|0]).join(''));if(n>=text.length)clearInterval(t)},40)
    return ()=>clearInterval(t)
  },[text])
  return <span aria-label={text}>{out}</span>
}
