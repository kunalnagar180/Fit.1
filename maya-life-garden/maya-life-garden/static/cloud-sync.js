/* Fit.1 account + cloud sync. Requires the public Supabase URL and anon key in supabase-config.js. */
(() => {
  "use strict";
  const config = window.FIT1_SUPABASE_CONFIG || {};
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || "") &&
    config.anonKey && !String(config.anonKey).includes("YOUR_SUPABASE");
  let client = null, user = null, timer = null, channel = null, applyingRemote = false, syncing = false;
  const native = () => !!window.Capacitor?.isNativePlatform?.() || location.protocol === "capacitor:";
  const el = (q) => document.querySelector(q);
  const note = (s, bad=false) => { if (typeof toast === "function") toast(s,bad); };
  const merge = (local, remote) => {
    const out = {...(remote || {})};
    for (const [collection, values] of Object.entries(local || {})) {
      if (values && typeof values === "object" && !Array.isArray(values)) out[collection] = {...(out[collection] || {}), ...values};
      else if (!(collection in out)) out[collection] = values;
    }
    return out;
  };
  function saveLocal(data) {
    S = data || {};
    if (native()) localStorage.setItem("fit1-local-data-v1", JSON.stringify(S));
    else return api("/api/import", {method:"POST", body:JSON.stringify(S)});
  }
  async function pullAndMerge() {
    const {data,error} = await client.from("fit1_user_data").select("payload").eq("user_id",user.id).maybeSingle();
    if (error) throw error;
    const local = JSON.parse(JSON.stringify(S || {}));
    if (!data) {
      const {error:e} = await client.from("fit1_user_data").upsert({user_id:user.id,payload:local,updated_at:new Date().toISOString()});
      if (e) throw e;
      return;
    }
    const merged = merge(local,data.payload);
    await saveLocal(merged);
    const {error:e} = await client.from("fit1_user_data").upsert({user_id:user.id,payload:merged,updated_at:new Date().toISOString()});
    if (e) throw e;
  }
  async function push() {
    if (!user || applyingRemote || syncing) return;
    syncing = true;
    try {
      const payload = JSON.parse(JSON.stringify(S || {}));
      const {error} = await client.from("fit1_user_data").upsert({user_id:user.id,payload,updated_at:new Date().toISOString()});
      if (error) throw error;
      const status = el("#fit1SyncStatus"); if(status) status.textContent = "Synced just now";
    } catch(e) { note("Cloud sync failed: "+e.message,true); }
    finally { syncing=false; }
  }
  function schedulePush() {
    if (!user || applyingRemote) return;
    clearTimeout(timer);
    const status=el("#fit1SyncStatus"); if(status) status.textContent="Syncing…";
    timer=setTimeout(push,900);
  }
  function subscribe() {
    if (channel) client.removeChannel(channel);
    channel=client.channel("fit1-user-"+user.id).on("postgres_changes",
      {event:"UPDATE",schema:"public",table:"fit1_user_data",filter:"user_id=eq."+user.id}, async payload => {
        if (syncing || applyingRemote || !payload.new?.payload) return;
        applyingRemote=true;
        try { await saveLocal(payload.new.payload); if(typeof render==="function") render(); const s=el("#fit1SyncStatus");if(s)s.textContent="Synced from another device"; }
        catch(e){note("Could not apply cloud changes: "+e.message,true);}
        finally {applyingRemote=false;}
      }).subscribe();
  }
  function renderAccount() {
    const box=el("#fit1AccountPanel"); if(!box)return;
    if(!configured) {
      box.innerHTML='<h2>Fit.1 account & cloud sync</h2><p class="muted">Cloud sync is prepared but needs a Supabase project URL and anon key. Configure <code>supabase-config.js</code> to activate sign-in.</p>';
      return;
    }
    if(user) {
      box.innerHTML='<h2>Fit.1 account</h2><p><b>'+esc(user.email || "Signed in with Google")+'</b></p><p class="muted" id="fit1SyncStatus">Connected · preparing sync…</p><div class="row wrap"><button class="btn ghost" id="fit1SyncNow">Sync now</button><button class="btn danger" id="fit1SignOut">Sign out</button></div>';
      el("#fit1SyncNow").onclick=()=>push();
      el("#fit1SignOut").onclick=async()=>{await client.auth.signOut();};
    } else {
      box.innerHTML='<h2>Fit.1 account & cloud sync</h2><p class="muted">Sign in on your phone and laptop with the same account.</p><label>Email<input id="fit1Email" type="email" autocomplete="email" placeholder="you@example.com"></label><label>Password<input id="fit1Password" type="password" autocomplete="current-password" placeholder="At least 6 characters"></label><div class="row wrap"><button class="btn" id="fit1Login">Log in</button><button class="btn ghost" id="fit1Signup">Create account</button><button class="btn ghost" id="fit1Google">Continue with Google</button></div><p class="muted" id="fit1AuthMessage"></p>';
      const message=s=>{const n=el("#fit1AuthMessage");if(n)n.textContent=s;};
      el("#fit1Login").onclick=async()=>{const {error}=await client.auth.signInWithPassword({email:el("#fit1Email").value.trim(),password:el("#fit1Password").value});message(error?.message || "Signing in…");};
      el("#fit1Signup").onclick=async()=>{const {error}=await client.auth.signUp({email:el("#fit1Email").value.trim(),password:el("#fit1Password").value,options:{emailRedirectTo:location.href.split("#")[0]}});message(error?.message || "Account created. Check your email to confirm, then log in.");};
      el("#fit1Google").onclick=async()=>{const {error}=await client.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.href.split("#")[0]}});if(error)message(error.message);};
    }
  }
  async function onUser(next) {
    user=next; renderAccount();
    if(!user){if(channel)client.removeChannel(channel);channel=null;return;}
    try { await pullAndMerge(); subscribe(); renderAccount(); const s=el("#fit1SyncStatus");if(s)s.textContent="Synced · "+user.email; if(typeof render==="function")render(); }
    catch(e){note("Account connected, but sync setup failed: "+e.message,true);}
  }
  function mount() {
    const settings=window.PAGES?.settings;
    if(!settings || settings.__fit1CloudWrapped)return;
    const original=settings;
    const wrapped=function(){const html=original();setTimeout(renderAccount,0);return html.replace('<div class="stack"><section class="card"><h2>Your data and backups</h2>','<div class="stack"><section class="card" id="fit1AccountPanel"><h2>Fit.1 account & cloud sync</h2><p class="muted">Loading account…</p></section><section class="card"><h2>Your data and backups</h2>');};
    wrapped.__fit1CloudWrapped=true; PAGES.settings=wrapped;
  }
  const start=async()=>{
    mount();
    if(!configured){renderAccount();return;}
    if(!window.supabase?.createClient){note("Supabase client did not load.",true);return;}
    client=window.supabase.createClient(config.url,config.anonKey);
    const {data}=await client.auth.getSession();
    await onUser(data.session?.user || null);
    client.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>onUser(session?.user || null),0);});
    const originalCommit=commit;
    commit=function(ops){originalCommit(ops);schedulePush();};
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(start,0));else setTimeout(start,0);
})();
