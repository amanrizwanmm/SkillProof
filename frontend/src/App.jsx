import React, { useEffect, useState } from 'react';

const API = 'http://localhost:5000/api';
async function api(path, token, options={}) {
  const response = await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})}});
  const data = await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.message||'Request failed.');
  return data;
}
function App(){
 const [token,setToken]=useState(localStorage.getItem('skillproof-token')||'');
 const [user,setUser]=useState(null),[page,setPage]=useState('Home'),[notice,setNotice]=useState('');
 useEffect(()=>{if(token)api('/me',token).then(d=>{setUser(d.user);setPage('Dashboard')}).catch(()=>{localStorage.removeItem('skillproof-token');setToken('')})},[]);
 const tell=(m)=>setNotice(m);
 async function login(email,password){const d=await api('/login','',{method:'POST',body:JSON.stringify({email,password})});localStorage.setItem('skillproof-token',d.token);setToken(d.token);setUser(d.user);setPage('Dashboard');tell('Welcome to SkillProof.')}
 async function register(name,email,password){const d=await api('/register','',{method:'POST',body:JSON.stringify({name,email,password})});tell(d.message);setPage('Login')}
 async function logout(){try{await api('/logout',token,{method:'POST'})}catch{}localStorage.removeItem('skillproof-token');setToken('');setUser(null);setPage('Home');tell('Logged out.')}
 const go=p=>{setPage(p);setNotice('')};
 return <div className="shell"><header><button className="brand" onClick={()=>go(user?'Dashboard':'Home')}>Skill<span>Proof</span></button><nav>{!user?<><button onClick={()=>go('Home')}>Home</button><button onClick={()=>go('Login')}>Login</button><button className="primary small" onClick={()=>go('Register')}>Register</button></>:<><button onClick={()=>go('Dashboard')}>Dashboard</button><button onClick={()=>go('Profile')}>Profile</button><button onClick={()=>go('Skills')}>Skills</button><button onClick={()=>go('Projects')}>Projects</button><button onClick={()=>go('Certificates')}>Certificates</button><button onClick={()=>go('Requests')}>Requests</button>{user.role==='admin'&&<button onClick={()=>go('Admin')}>Admin</button>}<button onClick={logout}>Logout</button></>}</nav></header>
 <main>{notice&&<div className="notice">{notice}</div>}{!user?(page==='Register'?<Auth title="Create your account" register onSubmit={register}/>:page==='Login'?<Auth title="Welcome back" onSubmit={login}/>:<section className="hero"><small>YOUR SKILLS. YOUR WORK. YOUR PROOF.</small><h1>Build a portfolio that <em>proves your skills.</em></h1><p>Bring your skills, projects and certificates together in one simple professional profile.</p><button className="primary" onClick={()=>go('Register')}>Create your portfolio</button> <button onClick={()=>go('Login')}>Login</button><div className="tiles"><article><h3>Showcase skills</h3><p>Record abilities and proficiency levels.</p></article><article><h3>Present projects</h3><p>Share project details and links.</p></article><article><h3>Manage certificates</h3><p>Keep credentials and verification status together.</p></article></div></section>):<LoggedIn page={page} user={user} token={token} go={go} tell={tell}/>}</main><footer>SkillProof · Digital Skill Portfolio and Verification Platform</footer></div>
}
function Auth({title,register=false,onSubmit}){const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState('');async function submit(e){e.preventDefault();setError('');try{await (register?onSubmit(name,email,password):onSubmit(email,password))}catch(x){setError(x.message)}}return <form className="panel auth" onSubmit={submit}><small>SKILLPROOF ACCOUNT</small><h2>{title}</h2>{error&&<p className="error">{error}</p>}{register&&<Field label="Full name" value={name} set={setName} required/>}<Field label="Email" type="email" value={email} set={setEmail} required/><Field label="Password (minimum 6 characters)" type="password" value={password} set={setPassword} required/><button className="primary">{register?'Register':'Login'}</button></form>}
function Field({label,value,set,type='text',required=false,options,multi=false}){return <label className="field"><span>{label}</span>{options?<select value={value} onChange={e=>set(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select>:multi?<textarea value={value} onChange={e=>set(e.target.value)} rows="3"/>:<input type={type} value={value??''} onChange={e=>set(e.target.value)} required={required}/>}</label>}
function Heading({title,desc}){return <div className="heading"><small>YOUR WORKSPACE</small><h1>{title}</h1><p>{desc}</p></div>}
function LoggedIn({page,user,token,go,tell}){if(page==='Dashboard')return <Dashboard user={user} token={token} go={go}/>;if(page==='Profile')return <Profile token={token} tell={tell}/>;if(page==='Skills')return <Resource title="Skills" path="skills" token={token} fields={[['name','Skill name'],['level','Proficiency','select',['Beginner','Intermediate','Advanced']],['category','Category']]} tell={tell}/>;if(page==='Projects')return <Resource title="Projects" path="projects" token={token} fields={[['title','Project title'],['description','Description','textarea'],['technologies','Technologies'],['project_url','Project URL']]} tell={tell}/>;if(page==='Certificates')return <Resource title="Certificates" path="certificates" token={token} fields={[['title','Certificate title'],['issuer','Issuing organisation'],['issue_date','Issue date','date'],['credential_url','Credential URL']]} tell={tell}/>;if(page==='Requests')return <Requests token={token} tell={tell}/>;if(page==='Admin'&&user.role==='admin')return <Admin token={token} tell={tell}/>;return <Dashboard user={user} token={token} go={go}/>;}

function Dashboard({user,token,go}) {
    const [stats,setStats] = useState({});

    useEffect(() => {
        api('/dashboard',token)
            .then(setStats)
            .catch(() => {});
    },[token]);

    const statistics = [
    {label:'Total Skills',value:stats.skills ?? 0},
    {label:'My Projects',value:stats.projects ?? 0},
    {label:'Certificates',value:stats.certificates ?? 0},
    {label:'Verification Requests',value:stats.requests ?? 0}
];

    const actions = [
    {title:'My Profile',description:'Manage your personal information and education.',page:'Profile'},
    {title:'My Skills',description:'Add your skills and update proficiency levels.',page:'Skills'},
    {title:'My Projects',description:'Showcase your work and project details.',page:'Projects'},
    {title:'Certificates',description:'Organise your achievements and credentials.',page:'Certificates'},
    {title:'Verification',description:'Submit certificates and check their status.',page:'Requests'}
];

    return (
        <div className="dashboard">

            <section className="dashboard-hero">
                <div className="dashboard-hero-content">
                    <span className="dashboard-tag">YOUR PERSONAL WORKSPACE</span>
                    <h1>Welcome back, <span>{user.name}</span>!</h1>
                    <p>
                        Your skills, projects and achievements all in one place.
                        Keep building your professional identity with SkillProof.
                    </p>
                    <button className="dashboard-button" onClick={() => go('Profile')}>
                        View My Profile →
                    </button>
                </div>
                <div className="dashboard-hero-symbol">SP</div>
            </section>

            <section className="dashboard-section">
                <div className="dashboard-section-heading">
                    <div>
                        <h2>Portfolio Overview</h2>
                        <p>A quick look at your professional progress.</p>
                    </div>
                </div>

                <div className="dashboard-stats">
                    {statistics.map(item => (
                        <article className="dashboard-stat" key={item.label}>
                            <div className="dashboard-stat-top">
                                <span>{item.label}</span>
                            </div>
                            <strong>{item.value}</strong>
                            <small>In your portfolio</small>
                        </article>
                    ))}
                </div>
            </section>

            <section className="dashboard-section">
                <div className="dashboard-section-heading">
                    <div>
                        <h2>Manage Your Portfolio</h2>
                        <p>Choose a section to view or update your information.</p>
                    </div>
                </div>

                <div className="dashboard-actions">
                    {actions.map(item => (
                        <article
                            className="dashboard-action-card"
                            key={item.page}
                            onClick={() => go(item.page)}
                        >
                            <h3>{item.title}</h3>
                            <p>{item.description}</p>
                            <span>Open section →</span>
                        </article>
                    ))}
                </div>
            </section>

            <section className="dashboard-bottom">
                <div>
                    <span className="dashboard-tag">KEEP GROWING</span>
                    <h2>Your achievements deserve to be seen.</h2>
                    <p>
                        Add your latest skills, projects and certificates
                        to build a stronger professional portfolio.
                    </p>
                </div>
                <button className="dashboard-button" onClick={() => go('Projects')}>
                    Add a Project →
                </button>
            </section>

        </div>
    );
}

function Profile({token,tell}){const [f,setF]=useState({name:'',email:'',education:'',bio:'',contact:''}),[error,setError]=useState('');useEffect(()=>{api('/profile',token).then(setF).catch(e=>setError(e.message))},[]);const change=(k,v)=>setF(o=>({...o,[k]:v}));async function save(e){e.preventDefault();try{const d=await api('/profile',token,{method:'PUT',body:JSON.stringify(f)});tell(d.message)}catch(e){setError(e.message)}}return <><Heading title="My profile" desc="Manage your personal and educational information."/><form className="panel form" onSubmit={save}>{error&&<p className="error">{error}</p>}<Field label="Full name" value={f.name} set={v=>change('name',v)} required/><Field label="Email" value={f.email} set={()=>{}}/><Field label="Education" value={f.education} set={v=>change('education',v)}/><Field label="Contact" value={f.contact} set={v=>change('contact',v)}/><Field label="Short bio" value={f.bio} set={v=>change('bio',v)} multi/><button className="primary">Save profile</button></form></>}
function Resource({title,path,token,fields,tell}){const blank=()=>Object.fromEntries(fields.map(f=>[f[0],f[2]==='select'?f[3][0]:'']));const [form,setForm]=useState(blank),[items,setItems]=useState([]),[editing,setEditing]=useState(null),[search,setSearch]=useState(''),[error,setError]=useState('');async function load(q=''){try{setItems(await api(`/${path}?search=${encodeURIComponent(q)}`,token));setError('')}catch(e){setError(e.message)}}useEffect(()=>{load()},[]);const change=(k,v)=>setForm(o=>({...o,[k]:v}));function edit(item){setEditing(item.id);setForm(Object.fromEntries(fields.map(f=>[f[0],item[f[0]]??''])))}function reset(){setEditing(null);setForm(blank())}async function save(e){e.preventDefault();try{const d=await api(editing?`/${path}/${editing}`:`/${path}`,token,{method:editing?'PUT':'POST',body:JSON.stringify(form)});tell(d.message);reset();load()}catch(e){setError(e.message)}}async function remove(id){if(!confirm('Delete this record?'))return;try{const d=await api(`/${path}/${id}`,token,{method:'DELETE'});tell(d.message);load(search)}catch(e){setError(e.message)}}return <><Heading title={`${title} management`} desc={`Add, display, search, update and delete ${title.toLowerCase()}.`}/><form className="panel form" onSubmit={save}><h2>{editing?'Edit':'Add'} {title.slice(0,-1)}</h2>{error&&<p className="error">{error}</p>}{fields.map((f,i)=><Field key={f[0]} label={f[1]} value={form[f[0]]} set={v=>change(f[0],v)} type={f[2]==='date'?'date':'text'} options={f[2]==='select'?f[3]:null} multi={f[2]==='textarea'} required={i===0}/>)}<button className="primary">{editing?'Update':'Add'} record</button> {editing&&<button type="button" onClick={reset}>Cancel</button>}</form><div className="list-head"><h2>Your {title.toLowerCase()}</h2><div className="search"><input placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)}/><button className="primary" onClick={()=>load(search)}>Search</button></div></div><div className="records">{items.map(it=><article className="record" key={it.id}><div><h3>{it[fields[0][0]]}</h3><p>{fields.slice(1).map(f=>it[f[0]]).filter(Boolean).join(' · ')}</p></div><div><button className="link" onClick={()=>edit(it)}>Edit</button><button className="link delete" onClick={()=>remove(it.id)}>Delete</button></div></article>)}{!items.length&&<p className="empty">No records found. Add your first record above.</p>}</div></>}
function Requests({token,tell}){const [certs,setCerts]=useState([]),[items,setItems]=useState([]),[id,setId]=useState(''),[error,setError]=useState('');async function load(){try{const [c,r]=await Promise.all([api('/certificates',token),api('/verification-requests',token)]);setCerts(c);setItems(r);if(!id&&c.length)setId(String(c[0].id))}catch(e){setError(e.message)}}useEffect(()=>{load()},[]);async function submit(e){e.preventDefault();try{const d=await api('/verification-requests',token,{method:'POST',body:JSON.stringify({certificate_id:id})});tell(d.message);load()}catch(e){setError(e.message)}}return <><Heading title="Verification requests" desc="Submit certificates to the administrator and track their status."/><form className="panel form" onSubmit={submit}><h2>Request verification</h2>{error&&<p className="error">{error}</p>}{certs.length?<><label className="field"><span>Select certificate</span><select value={id} onChange={e=>setId(e.target.value)}>{certs.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><button className="primary">Submit request</button></>:<p>Add a certificate first.</p>}</form><h2>Your requests</h2><div className="records">{items.map(r=><article className="record" key={r.id}><div><h3>{r.certificate_title}</h3><p>{r.remarks||'No remarks'}</p></div><b className={`status ${r.status.toLowerCase()}`}>{r.status}</b></article>)}{!items.length&&<p className="empty">No requests submitted.</p>}</div></>}
function Admin({token,tell}){const [requests,setRequests]=useState([]),[users,setUsers]=useState([]),[search,setSearch]=useState(''),[error,setError]=useState('');async function loadR(){try{setRequests(await api('/admin/requests',token))}catch(e){setError(e.message)}}async function loadU(q=''){try{setUsers(await api(`/admin/users?search=${encodeURIComponent(q)}`,token))}catch(e){setError(e.message)}}useEffect(()=>{loadR();loadU()},[]);async function review(id,status){const remarks=prompt('Optional remarks:')||'';try{const d=await api(`/admin/requests/${id}`,token,{method:'PUT',body:JSON.stringify({status,remarks})});tell(d.message);loadR()}catch(e){setError(e.message)}}return <><Heading title="Admin dashboard" desc="Review certificate verification requests and view registered users."/>{error&&<p className="error">{error}</p>}<h2>Verification requests</h2><div className="records">{requests.map(r=><article className="record" key={r.id}><div><h3>{r.certificate_title}</h3><p>{r.user_name} · {r.email} · {r.issuer}</p><b className={`status ${r.status.toLowerCase()}`}>{r.status}</b></div>{r.status==='Pending'&&<div><button className="link" onClick={()=>review(r.id,'Approved')}>Approve</button><button className="link delete" onClick={()=>review(r.id,'Rejected')}>Reject</button></div>}</article>)}{!requests.length&&<p className="empty">No requests.</p>}</div><div className="list-head"><h2>Registered users</h2><div className="search"><input placeholder="Search users" value={search} onChange={e=>setSearch(e.target.value)}/><button className="primary" onClick={()=>loadU(search)}>Search</button></div></div><div className="records">{users.map(u=><article className="record" key={u.id}><div><h3>{u.name}</h3><p>{u.email} · {u.role}</p></div></article>)}</div></>}
export default App;
