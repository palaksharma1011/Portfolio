import {createRoot} from 'react-dom/client'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {BrowserRouter,Routes,Route,NavLink,Link,useParams,useLocation} from 'react-router-dom'
import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import Defense from './Defense'
import Decrypt from './Decrypt'
import './styles.css'
gsap.registerPlugin(ScrollTrigger)

function useApi(path){
  const [s,set]=useState({})
  useEffect(()=>{fetch('/api/'+path).then(r=>{if(!r.ok)throw 0;return r.json()}).then(data=>set({data})).catch(()=>set({error:true}))},[path])
  return s
}
function Motion({children}){
  const ref=useRef()
  useLayoutEffect(()=>{
    const mm=gsap.matchMedia(ref)
    mm.add('(prefers-reduced-motion: no-preference)',()=>{
      gsap.utils.toArray('.big').forEach(e=>gsap.from(e,{yPercent:60,skewY:6,opacity:0,duration:1,ease:'power4.out',scrollTrigger:{trigger:e,start:'top 92%'}}))
      gsap.utils.toArray('.door').forEach(e=>gsap.from(e,{rotateX:-70,opacity:0,transformOrigin:'top',scrollTrigger:{trigger:e,start:'top bottom',end:'top 85%',scrub:1}}))
      gsap.utils.toArray('.photo').forEach(e=>gsap.from(e,{clipPath:'inset(50% 50% 50% 50%)',duration:1.4,ease:'expo.inOut',scrollTrigger:{trigger:e,start:'top 80%'}}))
    })
    mm.add('(min-width:800px) and (prefers-reduced-motion: no-preference)',()=>{
      const t=ref.current.querySelector('.track')
      if(t)gsap.to(t,{x:()=>-(t.scrollWidth-innerWidth),ease:'none',scrollTrigger:{trigger:'.rail',pin:true,scrub:1,start:'top top',end:()=>'+='+t.scrollWidth,invalidateOnRefresh:true}})
    })
    return ()=>mm.revert()
  },[])
  return <div ref={ref}>{children}</div>
}
const Cards=({items})=><div className="grid">{items.map(c=><article className="door" key={c.title}><h3>{c.title}</h3><p>{c.text}</p></article>)}</div>
const Cta=()=><section className="cta"><h2 className="big">Got a hard problem?</h2><Link className="btn" to="/contact">Send me a message</Link></section>
const Tile=({p})=><Link className="tile" to={'/projects/'+p.slug}><small>{p.tag}</small><h3>{p.title}</h3><p>{p.summary}</p><b>Open the file</b></Link>

function Home({me,projects}){return <Motion>
  <section className="hero"><div><h1 className="big"><Decrypt text={me.name}/></h1><p className="lead">{me.statement}</p><p>{me.headline}</p><Link className="btn" to="/projects">See my projects</Link></div><Defense/></section>
  <section className="rail"><h2>What I have built</h2><div className="track">{projects.map(p=><Tile p={p} key={p.slug}/>)}</div></section>
  <section><h2 className="big">Why I stand out</h2><Cards items={me.standout}/></section><Cta/></Motion>}
function About({me}){
  const [bad,setBad]=useState(false)
  return <Motion><section className="split"><div className="photo">{bad?<span>Your photo goes here<br/>public/me.jpg</span>:<img src={me.photo} alt={me.name} onError={()=>setBad(true)}/>}</div><div><h1 className="big">The person behind the code</h1><p className="lead">{me.story}</p></div></section>
  <section><h2 className="big">Qualities I bring</h2><Cards items={me.qualities}/></section>
  <section><h2 className="big">My toolkit</h2><div className="grid">{Object.entries(me.skills).map(([k,v])=><article className="door" key={k}><h3>{k}</h3><p>{v.join(', ')}</p></article>)}</div></section><Cta/></Motion>}
const Projects=({projects})=><Motion><section><h1 className="big">Project files</h1><div className="grid">{projects.map(p=><div className="door" key={p.slug}><Tile p={p}/></div>)}</div></section></Motion>
function Detail({projects}){
  const {slug}=useParams(), p=projects.find(x=>x.slug===slug)
  if(!p)return <section><h1>Project not found</h1><Link to="/projects">Back to all projects</Link></section>
  return <Motion key={slug}><section><h1 className="big">{p.title}</h1><p className="lead">{p.summary}</p><p>{p.stack.join(', ')}</p><Cards items={p.sections}/></section><Cta/></Motion>
}
function Journey(){
  const {data,error}=useApi('journey')
  if(!data)return <section>{error?'Could not load the journey. Check that the Go server is running.':'Loading'}</section>
  return <Motion><section><h1 className="big">The journey so far</h1><ol>{data.map(m=><li className="door" key={m.order}><small>{m.kind}</small><h3>{m.title}</h3><p>{m.text}</p></li>)}</ol></section><Cta/></Motion>
}
function Contact({me}){
  const [status,set]=useState('')
  const send=async e=>{e.preventDefault();const f=e.target;set('Sending')
    try{const r=await fetch('/api/contact',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(f)))});if(!r.ok)throw 0;f.reset();set('Message sent')}
    catch{set('Message not sent. Check your email address or write to me directly.')}}
  return <Motion><section className="split"><div><h1 className="big">Let's talk</h1><p className="lead"><a href={'mailto:'+me.email}>{me.email}</a></p><p>{me.location}</p></div>
  <form onSubmit={send}><input name="name" placeholder="Your name" aria-label="Your name" required/><input name="email" type="email" placeholder="Your email" aria-label="Your email" required/><textarea name="message" rows="6" placeholder="Your message" aria-label="Your message" required/><button className="btn">Send message</button><p role="status">{status}</p></form></section></Motion>
}
function App(){
  const a=useApi('profile'), b=useApi('projects'), {pathname}=useLocation(), bar=useRef()
  useEffect(()=>{scrollTo(0,0)},[pathname])
  useEffect(()=>{const f=()=>{const p=scrollY/(document.body.scrollHeight-innerHeight)||0;bar.current.style.transform=`scaleX(${p})`};addEventListener('scroll',f);f();return ()=>removeEventListener('scroll',f)},[pathname])
  const me=a.data, projects=b.data
  return <><i className="bar" ref={bar}/><nav>{[['/','Home'],['/about','About'],['/projects','Projects'],['/journey','Journey'],['/contact','Contact']].map(([to,n])=><NavLink key={to} to={to} end={to==='/'}>{n}</NavLink>)}</nav>
  {!me||!projects?<section><h2>{a.error||b.error?'Could not load. Start MongoDB and the Go server, then refresh.':'Unlocking'}</h2></section>:
  <main key={pathname}><Routes><Route path="/" element={<Home me={me} projects={projects}/>}/><Route path="/about" element={<About me={me}/>}/><Route path="/projects" element={<Projects projects={projects}/>}/><Route path="/projects/:slug" element={<Detail projects={projects}/>}/><Route path="/journey" element={<Journey/>}/><Route path="/contact" element={<Contact me={me}/>}/><Route path="*" element={<section><h1>Page not found</h1><Link to="/">Go home</Link></section>}/></Routes></main>}
  {me&&<footer><p>{me.name}</p>{Object.entries(me.socials).map(([k,v])=><a key={k} href={v} target="_blank" rel="noreferrer">{k}</a>)}<a href={'mailto:'+me.email}>Email</a></footer>}</>
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App/></BrowserRouter>)
