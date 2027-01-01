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
 useEffect(() => {
    const handleBack = (event) => {
        setPage(event.state?.page || (user ? 'Dashboard' : 'Home'));
        setNotice('');
    };

    window.addEventListener('popstate', handleBack);

    return () => {
        window.removeEventListener('popstate', handleBack);
    };
}, [user]);
 const tell=(m)=>setNotice(m);
 async function login(email,password){const d=await api('/login','',{method:'POST',body:JSON.stringify({email,password})});localStorage.setItem('skillproof-token',d.token);setToken(d.token);setUser(d.user);setPage('Dashboard'),window.history.pushState({ page: 'Dashboard' }, '', '#dashboard');tell('Welcome to SkillProof.')}
 async function register(name,email,password){const d=await api('/register','',{method:'POST',body:JSON.stringify({name,email,password})});tell(d.message);setPage('Login')}
 async function logout(){try{await api('/logout',token,{method:'POST'})}catch{}localStorage.removeItem('skillproof-token');setToken('');setUser(null);setPage('Home');tell('Logged out.')}
 const go = p => {
    window.history.pushState({ page: p }, '', `#${p.toLowerCase()}`);
    setPage(p);
    setNotice('');
};
 return <div className="shell"><header><button className="brand" onClick={()=>go(user?'Dashboard':'Home')}>
    <img src="/skillproof-logo.png" alt="SkillProof Logo" />
    Skill<span>Proof</span>
</button><nav>{!user?<><button onClick={()=>go('Home')}>Home</button><button onClick={()=>go('Login')}>Login</button><button className="primary small" onClick={()=>go('Register')}>Register</button></>:<><button onClick={()=>go('Dashboard')}>Dashboard</button><button onClick={()=>go('Profile')}>Profile</button><button onClick={()=>go('Skills')}>Skills</button><button onClick={()=>go('Projects')}>Projects</button><button onClick={()=>go('Certificates')}>Certificates</button><button onClick={()=>go('Requests')}>Requests</button>{user.role==='admin'&&<button onClick={()=>go('Admin')}>Admin</button>}<button onClick={logout}>Logout</button></>}</nav></header>
<main>
    {notice && <div className="notice">{notice}</div>}

    {!user ? (
        page === 'Register' ? (
            <Auth title="Create your account" register onSubmit={register}/>
        ) : page === 'Login' ? (
            <Auth title="Welcome back" onSubmit={login}/>
        ) : (
           <section className="hero">
    <small>YOUR SKILLS. YOUR WORK. YOUR PROOF.</small>

    <h1>
        Build a portfolio that <em>proves your skills.</em>
    </h1>

    <p>
        Bring your skills, projects and certificates together
        in one simple professional profile.
    </p>

    <button className="primary" onClick={() => go('Register')}>
        Create your portfolio
    </button>

    <button onClick={() => go('Login')}>
        Login
    </button>

    <div className="tiles">
        <article>
            <h3>Showcase skills</h3>
            <p>Record abilities and proficiency levels.</p>
        </article>

        <article>
            <h3>Present projects</h3>
            <p>Share project details and links.</p>
        </article>

        <article>
            <h3>Manage certificates</h3>
            <p>Keep credentials and verification status together.</p>
        </article>
    </div>
</section>
        )
    ) : (
        <>
            {page !== 'Dashboard' && (
                <button
                    className="back-dashboard-button"
                    onClick={() => go('Dashboard')}
                >
                    ← Back to Dashboard
                </button>
            )}

            <LoggedIn
                page={page}
                user={user}
                token={token}
                go={go}
                tell={tell}
            />
        </>
    )}
</main><footer>SkillProof · Digital Skill Portfolio and Verification Platform</footer></div>
}
function Auth({title,register=false,onSubmit}){const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState('');async function submit(e){e.preventDefault();setError('');try{await (register?onSubmit(name,email,password):onSubmit(email,password))}catch(x){setError(x.message)}}return <form className="panel auth" onSubmit={submit}><small>SKILLPROOF ACCOUNT</small><h2>{title}</h2>{error&&<p className="error">{error}</p>}{register&&<Field label="Full name" value={name} set={setName} required/>}<Field label="Email" type="email" value={email} set={setEmail} required/><Field label="Password (minimum 6 characters)" type="password" value={password} set={setPassword} required/><button className="primary">{register?'Register':'Login'}</button></form>}
function Field({label,value,set,type='text',required=false,options,multi=false}){return <label className="field"><span>{label}</span>{options?<select value={value} onChange={e=>set(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select>:multi?<textarea value={value} onChange={e=>set(e.target.value)} rows="3"/>:<input type={type} value={value??''} onChange={e=>set(e.target.value)} required={required}/>}</label>}
function Heading({title,desc}){return <div className="heading"><small>YOUR WORKSPACE</small><h1>{title}</h1><p>{desc}</p></div>}
function LoggedIn({page,user,token,go,tell}){if(page==='Dashboard')return <Dashboard user={user} token={token} go={go}/>;if(page==='Profile')return <Profile token={token} tell={tell}/>;if(page==='Skills')return <Resource title="Skills" path="skills" token={token} fields={[['name','Skill name'],['level','Proficiency','select',['Beginner','Intermediate','Advanced']],['category','Category']]} tell={tell}/>;if(page==='Projects')return <Resource title="Projects" path="projects" token={token} fields={[['title','Project title'],['description','Description','textarea'],['technologies','Technologies'],['project_url','Project URL']]} tell={tell}/>;if(page==='Certificates')return <Resource title="Certificates" path="certificates" token={token} fields={[['title','Certificate title'],['issuer','Issuing organisation'],['issue_date','Issue date','date'],['credential_url','Credential URL']]} tell={tell}/>;if(page==='Requests')return <Requests token={token} tell={tell}/>;if(page==='Admin'&&user.role==='admin')return <Admin token={token} tell={tell}/>;return <Dashboard user={user} token={token} go={go}/>;}


function Dashboard({user,token,go}) {
    const [stats,setStats] = useState({});
    const [profilePhoto,setProfilePhoto] = useState('');

useEffect(() => {
    api('/profile',token)
        .then(data => setProfilePhoto(data.photo || ''))
        .catch(() => {});
},[token]);
    const [coverIndex,setCoverIndex] = useState(0);
    const [stackIndex,setStackIndex] = useState(0);

    const coverDrag = React.useRef(null);
    const stackDrag = React.useRef(null);
    const coverWheel = React.useRef(0);
    const stackWheel = React.useRef(0);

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

    const moveCover = (direction) => {
        setCoverIndex(current =>
            (current + direction + statistics.length) % statistics.length
        );
    };

    const moveStack = (direction) => {
        setStackIndex(current =>
            (current + direction + actions.length) % actions.length
        );
    };

    const handleCoverWheel = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (Date.now() - coverWheel.current < 350) return;

        if (Math.abs(event.deltaY) > 20 || Math.abs(event.deltaX) > 20) {
            coverWheel.current = Date.now();
            moveCover((event.deltaY || event.deltaX) > 0 ? 1 : -1);
        }
    };

    const handleStackWheel = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (Date.now() - stackWheel.current < 350) return;

        if (Math.abs(event.deltaY) > 20 || Math.abs(event.deltaX) > 20) {
            stackWheel.current = Date.now();
            moveStack((event.deltaY || event.deltaX) > 0 ? 1 : -1);
        }
    };

    const handleCoverPointerDown = (event) => {
        coverDrag.current = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const handleCoverPointerUp = (event) => {
        if (coverDrag.current === null) return;

        const distance = event.clientX - coverDrag.current;
        coverDrag.current = null;

        if (Math.abs(distance) > 45) {
            moveCover(distance < 0 ? 1 : -1);
        }
    };

    const handleStackPointerDown = (event) => {
    stackDrag.current = event.clientX;
};

    const handleStackPointerUp = (event) => {
        if (stackDrag.current === null) return;

        const distance = event.clientX - stackDrag.current;
        stackDrag.current = null;

        if (Math.abs(distance) > 45) {
            moveStack(distance < 0 ? 1 : -1);
        }
    };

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
                <div className="dashboard-hero-symbol">
    {profilePhoto ? (
        <img src={profilePhoto} alt="Profile" />
    ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
    )}
</div>
            </section>

            <section className="dashboard-section">
                <div className="dashboard-section-heading">
                    <div>
                        <h2>Portfolio Overview</h2>
                        <p>A quick look at your professional progress.</p>
                    </div>
                </div>

                <div className="coverflow-wrapper">
                    <button
                        className="carousel-arrow coverflow-arrow"
                        onClick={() => moveCover(-1)}
                        aria-label="Previous statistic"
                    >
                        ‹
                    </button>

                    <div
                        className="dashboard-stats coverflow-track"
                        onWheelCapture={handleCoverWheel}
                        onPointerDown={handleCoverPointerDown}
                        onPointerUp={handleCoverPointerUp}
                        onPointerCancel={() => coverDrag.current = null}
                    >
                        {statistics.map((item,index) => {
                            const offset = (
                                (index - coverIndex + statistics.length + 2)
                                % statistics.length
                            ) - 2;

                            return (
                                <article
                                    className={`dashboard-stat coverflow-card ${offset === 0 ? 'is-active' : ''}`}
                                    key={item.label}
                                    style={{
                                     '--offset': offset,
                                      '--shift': offset === -1 ? '-175px' : offset === 1 ? '175px' : '0px',
                                          '--rotation': `${offset * -28}deg`
                                            }}
                                    onClick={() => setCoverIndex(index)}
                                >
                                    <div className="dashboard-stat-top">
                                        <span>{item.label}</span>
                                    </div>
                                    <strong>{item.value}</strong>
                                    <small>In your portfolio</small>
                                </article>
                            );
                        })}
                    </div>

                    <button
                        className="carousel-arrow coverflow-arrow"
                        onClick={() => moveCover(1)}
                        aria-label="Next statistic"
                    >
                        ›
                    </button>
                </div>

                <div className="carousel-indicators">
                    {statistics.map((item,index) => (
                        <button
                            key={item.label}
                            className={coverIndex === index ? 'active' : ''}
                            onClick={() => setCoverIndex(index)}
                            aria-label={`Show ${item.label}`}
                        />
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

                <div className="stacked-wrapper">
                    <button
                        className="carousel-arrow stacked-arrow"
                        onClick={() => moveStack(-1)}
                        aria-label="Previous portfolio section"
                    >
                        ‹
                    </button>

                    <div
                        className="dashboard-actions stacked-track"
                        onWheelCapture={handleStackWheel}
                        onPointerDown={handleStackPointerDown}
                        onPointerUp={handleStackPointerUp}
                        onPointerCancel={() => stackDrag.current = null}
                    >
                        {actions.map((item,index) => {
                            const depth = (
                                index - stackIndex + actions.length
                            ) % actions.length;

                            return (
                                <article
                                    className={`dashboard-action-card stacked-card ${depth === 0 ? 'is-active' : ''}`}
                                    key={item.page}
                                    style={{
    '--depth': depth,
    '--stack-y': `${depth * 15}px`,
    '--stack-scale': `${1 - depth * 0.055}`,
    '--stack-rotation': `${depth % 2 === 0 ? 1 : -1}deg`
}}
                                   onClick={() => {
    if (depth !== 0) {
        setStackIndex(index);
    } else {
    alert('Clicked: ' + item.page);
    go(item.page);
}
}}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            if (depth === 0) go(item.page);
                                            else setStackIndex(index);
                                        }
                                    }}
                                >
                                    <h3>{item.title}</h3>
                                    <p>{item.description}</p>
                                   <span
    onClick={(event) => {
        event.stopPropagation();
        if (depth === 0) {
            go(item.page);
        } else {
            setStackIndex(index);
        }
    }}
    style={{ cursor: 'pointer' }}
>
    {depth === 0 ? 'Open section →' : 'Bring to front →'}
</span>
                                </article>
                            );
                        })}
                    </div>

                    <button
                        className="carousel-arrow stacked-arrow"
                        onClick={() => moveStack(1)}
                        aria-label="Next portfolio section"
                    >
                        ›
                    </button>
                </div>

                <div className="carousel-indicators stacked-indicators">
                    {actions.map((item,index) => (
                        <button
                            key={item.page}
                            className={stackIndex === index ? 'active' : ''}
                            onClick={() => setStackIndex(index)}
                            aria-label={`Show ${item.title}`}
                        />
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

function Profile({token,tell}) {
    const [f,setF] = useState({
        name: '',
        email: '',
        education: '',
        bio: '',
        contact: '',
        photo: '',
        profileCompleted: false
    });

    const [error,setError] = useState('');
    const [editing,setEditing] = useState(false);
    const [loading,setLoading] = useState(true);
    const [skills,setSkills] = useState([]);

   useEffect(() => {
    api('/profile',token)
        .then(data => {
            setF({
                name: data.name || '',
                email: data.email || '',
                education: data.education || '',
                bio: data.bio || '',
                contact: data.contact || '',
                photo: data.photo || '',
                profileCompleted: Boolean(data.profileCompleted)
            });

            setEditing(!data.profileCompleted);
        })
        .catch(e => setError(e.message))
        .finally(() => setLoading(false));

    api('/skills',token)
        .then(data => setSkills(data))
        .catch(e => setError(e.message));
},[token]);

    const change = (k,v) => {
        setF(old => ({...old,[k]:v}));
    };

    const uploadPhoto = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!['image/jpeg','image/png','image/webp'].includes(file.type)) {
            setError('Please select a JPG, PNG or WEBP image.');
            event.target.value = '';
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setError('Photo must be smaller than 2 MB.');
            event.target.value = '';
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            change('photo',reader.result);
            setError('');
        };

        reader.onerror = () => {
            setError('Unable to read this photo.');
        };

        reader.readAsDataURL(file);
    };

    async function save(e) {
        e.preventDefault();
        setError('');

        try {
            const d = await api('/profile',token,{
                method: 'PUT',
                body: JSON.stringify(f)
            });

            setF(old => ({
                ...old,
                profileCompleted: true
            }));

            setEditing(false);
            tell(d.message);
        } catch(e) {
            setError(e.message);
        }
    }

    if (loading) {
        return <div className="profile-loading">Loading profile...</div>;
    }

    const PersonIcon = () => (
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
    );

    const Photo = ({className = ''}) => (
        <div className={`profile-photo ${className}`}>
            {f.photo
                ? <img src={f.photo} alt="Profile" />
                : <PersonIcon />
            }
        </div>
    );

    if (!editing && f.profileCompleted) {
        return (
            <div className="profile-page">
                <Heading
                    title="My Profile"
                    desc="Your professional identity and personal information."
                />

                <div className="profile-display">
                    <div className="profile-display-header">
                        <Photo className="profile-display-photo" />

                        <div className="profile-display-name">
                            <h2>{f.name}</h2>
                            <p>{f.education || 'Education not added'}</p>
                        </div>
                    </div>

                    <div className="profile-display-details">
                        <div>
                            <span>Email address</span>
                            <p>{f.email || 'Not added'}</p>
                        </div>

                        <div>
                            <span>Contact</span>
                            <p>{f.contact || 'Not added'}</p>
                        </div>

                        <div className="profile-bio">
                            <span>About me</span>
                            <p>{f.bio || 'No bio added yet.'}</p>
                        </div>
                    </div>
                    <div className="profile-skills-section">
    <h2>My Skills</h2>
    <p className="profile-skills-description">
        Skills and proficiency levels in my portfolio.
    </p>

    <div className="profile-skills-list">
        {skills.map(skill => (
            <div className="profile-skill-item" key={skill.id}>
                <h3>{skill.name}</h3>
                <span>{skill.level}</span>
            </div>
        ))}

        {!skills.length && (
            <p className="empty">
                No skills added yet. Add skills to your portfolio.
            </p>
        )}
    </div>
</div>

                    <div className="profile-display-actions">
                        <button
                            className="primary"
                            type="button"
                            onClick={() => {
                                setEditing(true);
                                setError('');
                            }}
                        >
                            Edit Profile
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="profile-page">
            <Heading
                title={f.profileCompleted ? 'Edit Profile' : 'Create Your Profile'}
                desc="Add your personal and educational information."
            />

            <form className="panel form profile-form" onSubmit={save}>
                {error && <p className="error">{error}</p>}

                <div className="profile-photo-upload">
                    <Photo className="profile-edit-photo" />

                    <div>
                        <label htmlFor="profilePhotoInput">
                            Profile photo
                        </label>

                        <input
                            id="profilePhotoInput"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={uploadPhoto}
                        />

                        <small>JPG, PNG or WEBP. Maximum size: 2 MB.</small>
                    </div>
                </div>

                <Field
                    label="Full name"
                    value={f.name}
                    set={v => change('name',v)}
                    required
                />

                <Field
                    label="Email"
                    value={f.email}
                    set={() => {}}
                />

                <Field
                    label="Education"
                    value={f.education}
                    set={v => change('education',v)}
                />

                <Field
                    label="Contact"
                    value={f.contact}
                    set={v => change('contact',v)}
                />

                <Field
                    label="Short bio"
                    value={f.bio}
                    set={v => change('bio',v)}
                    multi
                />

                <div className="profile-form-actions">
                    <button className="primary" type="submit">
                        Save Profile
                    </button>

                    {f.profileCompleted && (
                        <button
                            className="profile-cancel-button"
                            type="button"
                            onClick={() => {
                                setEditing(false);
                                setError('');
                            }}
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
}

function Resource({ title, path, token, fields, tell }) {
    const blank = () =>
        Object.fromEntries(
            fields.map(f => [f[0], f[2] === 'select' ? f[3][0] : ''])
        );

    const [form, setForm] = useState(blank);
    const [items, setItems] = useState([]);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState('');
    const [error, setError] = useState('');

    async function load(q = '') {
        try {
            setItems(
                await api(`/${path}?search=${encodeURIComponent(q)}`, token)
            );
            setError('');
        } catch (e) {
            setError(e.message);
        }
    }

   useEffect(() => {
    setItems([]);
    setSearch('');
    setEditing(null);
    setForm(blank());
    load('');
}, [path, token]);

    const change = (k, v) => {
        setForm(old => ({ ...old, [k]: v }));
    };

    function edit(item) {
        setEditing(item.id);
        setForm(
            Object.fromEntries(
                fields.map(f => [f[0], item[f[0]] ?? ''])
            )
        );
        setError('');
    }

    function reset() {
        setEditing(null);
        setForm(blank());
    }

    async function save(e) {
        e.preventDefault();
        setError('');

        try {
            const d = await api(
                editing ? `/${path}/${editing}` : `/${path}`,
                token,
                {
                    method: editing ? 'PUT' : 'POST',
                    body: JSON.stringify(form)
                }
            );

            tell(d.message);
            reset();
            load(search);
        } catch (e) {
            setError(e.message);
        }
    }

    async function remove(id) {
        if (!confirm('Delete this record?')) return;

        try {
            const d = await api(`/${path}/${id}`, token, {
                method: 'DELETE'
            });

            tell(d.message);
            load(search);
        } catch (e) {
            setError(e.message);
        }
    }

    return (
        <>
            <Heading
                title={`${title} management`}
                desc={`Organise and manage your ${title.toLowerCase()} in your professional portfolio.`}
            />

            {error && <p className="error">{error}</p>}

            {/* SEARCH AND EXISTING RECORDS */}

            <section className="resource-section">

                <div className="resource-top">
                    <div>
                        <h2>My {title}</h2>
                        <p>Your saved portfolio information.</p>
                    </div>

                    <div className="search">
                        <input
                            placeholder={`Search ${title.toLowerCase()}...`}
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') load(search);
                            }}
                        />

                        <button
                            className="primary"
                            type="button"
                            onClick={() => load(search)}
                        >
                            Search
                        </button>
                    </div>
                </div>

                <div className="records">
                    {items.map(it => (
                        <article className="record resource-record" key={it.id}>

                            <div className="resource-record-info">

                                {path === 'projects' ? (
                                    <>
                                        <h3>
                                            {it.project_url ? (
                                                <a
                                                    href={it.project_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    {it.title}
                                                </a>
                                            ) : it.title}
                                        </h3>
                                        <p>{it.description}</p>
                                        {it.technologies && (
                                            <small>
                                                Technologies: {it.technologies}
                                            </small>
                                        )}
                                    </>
                                ) : path === 'skills' ? (
                                    <>
                                        <h3>{it.name}</h3>
                                        <p>
                                            {it.level}
                                            {it.category && ` · ${it.category}`}
                                        </p>
                                    </>
                                ) : path === 'certificates' ? (
                                    <>
                                        <h3>{it.title}</h3>
                                        <p>
                                            {it.issuer}
                                            {it.issue_date && ` · ${it.issue_date}`}
                                        </p>
                                        {it.credential_url && (
                                            <a
                                                href={it.credential_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                View Certificate
                                            </a>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <h3>{it[fields[0][0]]}</h3>
                                        <p>
                                            {fields.slice(1)
                                                .map(f => it[f[0]])
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </p>
                                    </>
                                )}

                            </div>

                            <div className="resource-record-actions">
                                <button
                                    className="link"
                                    type="button"
                                    onClick={() => edit(it)}
                                >
                                    Edit
                                </button>

                                <button
                                    className="link delete"
                                    type="button"
                                    onClick={() => remove(it.id)}
                                >
                                    Delete
                                </button>
                            </div>

                        </article>
                    ))}

                    {!items.length && (
                        <p className="empty">
                            No {title.toLowerCase()} found. Add your first record below.
                        </p>
                    )}
                </div>

            </section>

            {/* ADD / EDIT FORM BELOW THE RECORDS */}

            <section className="resource-form-section">

                <div className="resource-form-heading">
                    <h2>{editing ? 'Update' : 'Add'} {title.slice(0, -1)}</h2>
                    <p>
                        {editing
                            ? 'Make changes to your saved information.'
                            : `Add new information to your ${title.toLowerCase()}.`}
                    </p>
                </div>

                <form className="panel form resource-form" onSubmit={save}>

                    {fields.map((f, i) => (
                        <Field
                            key={f[0]}
                            label={f[1]}
                            value={form[f[0]]}
                            set={v => change(f[0], v)}
                            type={f[2] === 'date' ? 'date' : 'text'}
                            options={f[2] === 'select' ? f[3] : null}
                            multi={f[2] === 'textarea'}
                            required={i === 0}
                        />
                    ))}

                    <div className="resource-form-buttons">
                        <button className="primary" type="submit">
                            {editing ? 'Update Record' : 'Add Record'}
                        </button>

                        {editing && (
                            <button type="button" onClick={reset}>
                                Cancel
                            </button>
                        )}
                    </div>

                </form>

            </section>
        </>
    );
}
function Requests({token,tell}){const [certs,setCerts]=useState([]),[items,setItems]=useState([]),[id,setId]=useState(''),[error,setError]=useState('');async function load(){try{const [c,r]=await Promise.all([api('/certificates',token),api('/verification-requests',token)]);setCerts(c);setItems(r);if(!id&&c.length)setId(String(c[0].id))}catch(e){setError(e.message)}}useEffect(()=>{load()},[]);async function submit(e){e.preventDefault();try{const d=await api('/verification-requests',token,{method:'POST',body:JSON.stringify({certificate_id:id})});tell(d.message);load()}catch(e){setError(e.message)}}return <><Heading title="Verification requests" desc="Submit certificates to the administrator and track their status."/><form className="panel form" onSubmit={submit}><h2>Request verification</h2>{error&&<p className="error">{error}</p>}{certs.length?<><label className="field"><span>Select certificate</span><select value={id} onChange={e=>setId(e.target.value)}>{certs.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><button className="primary">Submit request</button></>:<p>Add a certificate first.</p>}</form><h2>Your requests</h2><div className="records">{items.map(r=><article className="record" key={r.id}><div><h3>{r.certificate_title}</h3><p>{r.remarks||'No remarks'}</p></div><b className={`status ${r.status.toLowerCase()}`}>{r.status}</b></article>)}{!items.length&&<p className="empty">No requests submitted.</p>}</div></>}

function Admin({token,tell}){
    const [requests,setRequests]=useState([]);
    const [users,setUsers]=useState([]);
    const [search,setSearch]=useState('');
    const [error,setError]=useState('');
    const [selectedUser,setSelectedUser]=useState(null);
    const [userDetails,setUserDetails]=useState(null);
    const [detailsLoading,setDetailsLoading]=useState(false);

    async function loadR(){
        try{
            setRequests(await api('/admin/requests',token));
        }catch(e){
            setError(e.message);
        }
    }

    async function loadU(q=''){
        try{
            setUsers(await api(`/admin/users?search=${encodeURIComponent(q)}`,token));
        }catch(e){
            setError(e.message);
        }
    }

    useEffect(()=>{
        loadR();
        loadU();
    },[]);

    async function openUser(u){
        setSelectedUser(u);
        setUserDetails(null);
        setDetailsLoading(true);
        setError('');

        try{
            const data=await api(`/admin/users/${u.id}`,token);
            setUserDetails(data);
        }catch(e){
            setError(e.message);
        }finally{
            setDetailsLoading(false);
        }
    }

    async function review(id,status){
        const remarks=prompt('Optional remarks:')||'';

        try{
            const d=await api(`/admin/requests/${id}`,token,{
                method:'PUT',
                body:JSON.stringify({status,remarks})
            });

            tell(d.message);
            loadR();
        }catch(e){
            setError(e.message);
        }
    }

    return <>
        <Heading
            title="Admin dashboard"
            desc="Review certificate verification requests and manage registered users."
        />

        {error&&<p className="error">{error}</p>}

        <h2>Verification requests</h2>

        <div className="records">
            {requests.map(r=>(
                <article className="record" key={r.id}>
                    <div>
                        <h3>{r.certificate_title}</h3>
                        <p>{r.user_name} · {r.email} · {r.issuer}</p>
                        <b className={`status ${r.status.toLowerCase()}`}>
                            {r.status}
                        </b>
                        {r.remarks&&<p>Remarks: {r.remarks}</p>}
                    </div>

                    {r.status==='Pending'&&
                        <div>
                            <button className="link" onClick={()=>review(r.id,'Approved')}>
                                Approve
                            </button>
                            <button className="link delete" onClick={()=>review(r.id,'Rejected')}>
                                Reject
                            </button>
                        </div>
                    }
                </article>
            ))}

            {!requests.length&&<p className="empty">No verification requests.</p>}
        </div>

        <div className="list-head">
            <h2>Registered users</h2>

            <div className="search">
                <input
                    placeholder="Search users"
                    value={search}
                    onChange={e=>setSearch(e.target.value)}
                />
                <button className="primary" onClick={()=>loadU(search)}>
                    Search
                </button>
            </div>
        </div>

        <div className="records">
            {users.map(u=>(
                <article className="record" key={u.id}>
                    <div>
                        <h3>{u.name}</h3>
                        <p>{u.email} · {u.role}</p>
                    </div>

                    <button
                        className="link"
                        onClick={()=>openUser(u)}
                    >
                        View Portfolio →
                    </button>
                </article>
            ))}

            {!users.length&&<p className="empty">No registered users found.</p>}
        </div>

        {selectedUser&&
            <section className="admin-user-details">
                <button
                    className="link"
                    onClick={()=>{
                        setSelectedUser(null);
                        setUserDetails(null);
                    }}
                >
                    ← Back to users
                </button>

                <h2>User Portfolio</h2>

                {detailsLoading&&<p className="empty">Loading user portfolio...</p>}

                {userDetails&&<>
                    <div className="admin-user-header">
                        {userDetails.user.photo?
                            <img
                                src={userDetails.user.photo}
                                alt="Profile"
                                className="admin-user-photo"
                            />
                            :
                            <div className="admin-user-photo admin-user-placeholder">
                                {userDetails.user.name?.charAt(0)?.toUpperCase()||'U'}
                            </div>
                        }

                        <div>
                            <h2>{userDetails.user.name}</h2>
                            <p>{userDetails.user.email}</p>
                            <p>{userDetails.user.role}</p>
                        </div>
                    </div>

                    <div className="admin-detail-section">
                        <h3>Personal Information</h3>
                        <p><strong>Name:</strong> {userDetails.user.name||'Not provided'}</p>
                        <p><strong>Email:</strong> {userDetails.user.email||'Not provided'}</p>
                        <p><strong>Education:</strong> {userDetails.user.education||'Not provided'}</p>
                        <p><strong>Contact:</strong> {userDetails.user.contact||'Not provided'}</p>
                        <p><strong>About:</strong> {userDetails.user.bio||'Not provided'}</p>
                    </div>

                    <div className="admin-detail-section">
                        <h3>Skills ({userDetails.skills.length})</h3>

                        {userDetails.skills.map(s=>(
                            <div className="admin-detail-record" key={s.id}>
                                <strong>{s.name}</strong>
                                <span>{s.level}</span>
                            </div>
                        ))}

                        {!userDetails.skills.length&&<p className="empty">No skills added.</p>}
                    </div>

                    <div className="admin-detail-section">
                        <h3>Projects ({userDetails.projects.length})</h3>

                        {userDetails.projects.map(p=>(
                            <div className="admin-detail-record" key={p.id}>
                                <h4>
                                    {p.project_url?
                                        <a href={p.project_url} target="_blank" rel="noopener noreferrer">
                                            {p.title}
                                        </a>
                                        :
                                        p.title
                                    }
                                </h4>
                                <p>{p.description||'No description provided.'}</p>
                                <p><strong>Technologies:</strong> {p.technologies||'Not specified'}</p>
                            </div>
                        ))}

                        {!userDetails.projects.length&&<p className="empty">No projects added.</p>}
                    </div>

                    <div className="admin-detail-section">
                        <h3>Certificates ({userDetails.certificates.length})</h3>

                        {userDetails.certificates.map(c=>(
                            <div className="admin-detail-record" key={c.id}>
                                <h4>{c.title}</h4>
                                <p><strong>Issuer:</strong> {c.issuer||'Not provided'}</p>
                                <p><strong>Issue date:</strong> {c.issue_date||'Not provided'}</p>

                                {c.credential_url&&
                                    <a href={c.credential_url} target="_blank" rel="noopener noreferrer">
                                        View Certificate
                                    </a>
                                }
                            </div>
                        ))}

                        {!userDetails.certificates.length&&<p className="empty">No certificates added.</p>}
                    </div>

                    <div className="admin-detail-section">
                        <h3>Verification History ({userDetails.requests.length})</h3>

                        {userDetails.requests.map(r=>(
                            <div className="admin-detail-record" key={r.id}>
                                <h4>{r.certificate_title}</h4>
                                <p><strong>Issuer:</strong> {r.issuer}</p>
                                <p>
                                    <strong>Status:</strong>{' '}
                                    <span className={`status ${r.status.toLowerCase()}`}>
                                        {r.status}
                                    </span>
                                </p>
                                {r.remarks&&<p><strong>Remarks:</strong> {r.remarks}</p>}
                            </div>
                        ))}

                        {!userDetails.requests.length&&<p className="empty">No verification history.</p>}
                    </div>
                </>}
            </section>
        }
    </>;
}
export default App;
