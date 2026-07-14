const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const targetContent = `    if (sortBy === 'distance') {
      const distA = parseFloat(a.distance) || 0;
      const distB = parseFloat(b.distance) || 0;
      return distA - distB;
    }
    return 0;
  });

  const safeHeroIndex = heroIndex >= promosList.length ? 0 : heroIndex;
  const currentPromo = promosList[safeHeroIndex];

  if (showSplash) {
    return <SplashCarousel onComplete={() => setShowSplash(false)} />;
  }`;

const replacementContent = targetContent + `

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-brand-bg flex flex-col max-w-md mx-auto shadow-2xl relative border-x border-brand-border overflow-y-auto" id="parva-login-container">
        <Helmet>
          <title>Welcome to Parva | Login</title>
        </Helmet>
        
        <AnimatePresence>
          {successNotification && (
            <motion.div
              initial={{ opacity: 0, y: -50, scale: 0.9 }}
              animate={{ opacity: 1, y: 20, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className="fixed top-16 left-6 right-6 max-w-[340px] mx-auto bg-brand-text text-white px-4 py-3 rounded-xl shadow-xl z-50 flex items-center gap-2.5 border border-white/10"
            >
              <div className="w-6 h-6 rounded-full bg-brand-success flex items-center justify-center shrink-0">
                <Check size={12} strokeWidth={3} />
              </div>
              <p className="text-sm font-semibold tracking-wide flex-1 leading-tight">{successNotification}</p>
            </motion.div>
          )}
        </AnimatePresence>
        
        <div className="p-6 pt-12 flex-1 flex flex-col justify-center">
            {/* GATED ACCESS: Unified Multi-Role Login Gateway */}
            <div className="bg-white rounded-[28px] border border-brand-border p-6 shadow-sm space-y-5 animate-in fade-in duration-300">
              <div className="text-center space-y-1.5">
                <div className="w-14 h-14 rounded-2xl bg-brand-primary-light flex items-center justify-center text-brand-primary mx-auto shadow-inner">
                  <Sparkles size={26} className="animate-pulse" />
                </div>
                <h3 className="font-extrabold text-brand-text text-base">Welcome to PARVA</h3>
                <p className="text-xs text-brand-text-secondary">Unlock verified event vendors, contact links & customized planner tools</p>
              </div>

              {/* Sub-tab selection for User, Vendor, and Admin Roles */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-50 rounded-xl border border-brand-border">
                {[
                  { id: 'user', label: 'User Portal' },
                  { id: 'vendor', label: 'Vendor Hub' },
                  { id: 'admin', label: 'Admin Console' }
                ].map((role) => (
                  <button
                    key={role.id}
                    onClick={() => setLoginRole(role.id as any)}
                    className={\`py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition duration-200 \${
                      loginRole === role.id
                        ? 'bg-brand-primary text-white shadow-sm'
                        : 'text-brand-text-secondary hover:text-brand-text'
                    }\`}
                  >
                    {role.label}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                {loginRole === 'user' && (
                  /* User Sign Up Form */
                  <div className="space-y-3.5">
                    {/* Google Sign-In Button */}
                    <button
                      onClick={async () => {
                        try {
                          const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
                          const provider = new GoogleAuthProvider();
                          const result = await signInWithPopup(getAuthInstance(), provider);
                          const user = result.user;
                          
                          const newUser = {
                            name: user.displayName || 'User',
                            email: user.email || '',
                            phone: '',
                            city: 'Mumbai',
                            role: 'user'
                          };
                          setCurrentUser(newUser);
                          localStorage.setItem('parva_user', JSON.stringify(newUser));
                          
                          // Save user to Firestore
                          const db = getDb();
                          const { doc, setDoc } = await import('firebase/firestore');
                          await setDoc(doc(db, 'users', user.uid), newUser);
                          
                          showNotification('🎉 Google Sign-In Successful! Welcome to PARVA.');
                        } catch (error) {
                          console.error('Error signing in:', error);
                          showNotification('Error signing in. Please try again.');
                        }
                      }}
                      className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-gray-50 border border-brand-border rounded-xl py-3 px-4 text-xs font-bold text-brand-text shadow-sm transition active:scale-[0.99]"
                      type="button"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      <span>Sign in with Google</span>
                    </button>

                    <div className="flex items-center gap-3 my-1">
                      <div className="h-px bg-gray-100 flex-1" />
                      <span className="text-[8px] font-bold text-brand-text-secondary uppercase tracking-widest">or register manually</span>
                      <div className="h-px bg-gray-100 flex-1" />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-brand-text-secondary uppercase tracking-wider block mb-1">Full Name</label>
                      <input
                        type="text"
                        placeholder="Devansh Sharma"
                        value={loginName}
                        onChange={(e) => setLoginName(e.target.value)}
                        className="w-full bg-[#FCFBF8] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary focus:bg-white transition"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-brand-text-secondary uppercase tracking-wider block mb-1">WhatsApp Phone</label>
                        <input
                          type="tel"
                          placeholder="9999912345"
                          value={loginPhone}
                          onChange={(e) => setLoginPhone(e.target.value)}
                          className="w-full bg-[#FCFBF8] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary focus:bg-white transition"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-brand-text-secondary uppercase tracking-wider block mb-1">Target City</label>
                        <select
                          value={loginCity}
                          onChange={(e) => setLoginCity(e.target.value)}
                          className="w-full bg-[#FCFBF8] border border-brand-border rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary focus:bg-white transition"
                        >
                          {['Mumbai', 'Delhi NCR', 'Bangalore', 'Pune', 'Kolhapur'].map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-brand-text-secondary uppercase tracking-wider block mb-1">Email Address</label>
                      <input
                        type="email"
                        placeholder="devansh@parva.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full bg-[#FCFBF8] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary focus:bg-white transition"
                      />
                    </div>

                    <button
                      onClick={async () => {
                        if (!loginName || !loginPhone || !loginEmail) {
                          showNotification('⚠️ Please complete all fields to sign up!');
                          return;
                        }
                        const newUserObj = { 
                          name: loginName, 
                          phone: loginPhone, 
                          email: loginEmail, 
                          city: loginCity,
                          role: 'user'
                        };
                        
                        try {
                          const db = getDb();
                          const { doc, setDoc } = await import('firebase/firestore');
                          const userDocId = \`user-\${Date.now()}\`;
                          await setDoc(doc(db, 'users', userDocId), newUserObj);
                          
                          setCurrentUser(newUserObj);
                          localStorage.setItem('parva_user', JSON.stringify(newUserObj));
                          setCurrentCity(loginCity);

                          const newCount = loginsCount + 1;
                          setLoginsCount(newCount);
                          localStorage.setItem('parva_logins_count', String(newCount));

                          showNotification(\`Namaste \${loginName}! Profile created successfully.\`);
                        } catch (err) {
                          console.error(err);
                          showNotification('❌ Error registering user. Please try again.');
                        }
                      }}
                      className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white font-extrabold text-xs py-3.5 rounded-xl transition shadow-md shadow-brand-primary/10 mt-2"
                    >
                      Create Account & Unlock App
                    </button>
                  </div>
                )}

                {loginRole === 'vendor' && (
                  /* Vendor Secure Access ID Entry */
                  <div className="space-y-4 bg-brand-primary-light/10 p-4.5 rounded-2xl border border-brand-primary/10">
                    <div className="flex items-center gap-1.5 text-brand-primary">
                      <Sparkles size={16} />
                      <span className="text-[10px] font-black uppercase tracking-widest block">VENDOR DASHBOARD LOCK</span>
                    </div>
                    
                    <p className="text-[11px] text-brand-text-secondary leading-relaxed">
                      Please enter your unique PARVA Vendor ID generated by our administrators. This grants you exclusive access to edit your details and see customer enquiries.
                    </p>

                    <div>
                      <label className="text-[10px] font-bold text-brand-primary block mb-1">Unique Vendor ID</label>
                      <input
                        type="text"
                        placeholder="e.g. PARVA-V-1234"
                        value={loginVendorId}
                        onChange={(e) => setLoginVendorId(e.target.value)}
                        className="w-full bg-white border border-brand-primary/20 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-brand-primary transition"
                      />
                    </div>

                    <button
                      onClick={() => {
                        if (!loginVendorId) {
                          showNotification('⚠️ Please enter your PARVA Vendor ID.');
                          return;
                        }
                        const matchingVendor = vendors.find(v => v.id.trim().toUpperCase() === loginVendorId.trim().toUpperCase());
                        if (matchingVendor) {
                          const vendorUserObj = {
                            id: matchingVendor.id,
                            name: matchingVendor.name,
                            role: 'vendor',
                            vendorId: matchingVendor.id,
                            category: matchingVendor.category
                          };
                          setCurrentUser(vendorUserObj);
                          localStorage.setItem('parva_user', JSON.stringify(vendorUserObj));
                          showNotification(\`💼 Welcoming Vendor: \${matchingVendor.name}! Dashboard Loaded.\`);
                        } else {
                          showNotification('❌ Invalid Vendor ID. Please enter a valid unique ID.');
                        }
                      }}
                      className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white font-extrabold text-xs py-3 rounded-xl transition shadow-md shadow-brand-primary/10"
                    >
                      Verify ID & Enter Hub
                    </button>
                  </div>
                )}

                {loginRole === 'admin' && (
                  /* Secure Admin Console Authentication */
                  <div className="space-y-4 bg-gray-950 text-white p-4.5 rounded-2xl border border-white/10 shadow-xl">
                    <div className="flex items-center gap-1.5 text-amber-400">
                      <Sparkles size={16} />
                      <span className="text-[10px] font-black uppercase tracking-widest block">ADMIN SECURE ENTRY</span>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-300 block mb-1">Administrator Username/Email</label>
                      <input
                        type="text"
                        placeholder="devansh@parva.com"
                        value={loginAdminEmail}
                        onChange={(e) => setLoginAdminEmail(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-amber-400 focus:bg-white/10 text-white transition"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-300 block mb-1">Security Password</label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={loginAdminPassword}
                        onChange={(e) => setLoginAdminPassword(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-amber-400 focus:bg-white/10 text-white transition"
                      />
                      <span className="text-[9px] text-gray-400 mt-2 block">💡 Administrator credentials: <b>devansh@parva.com</b> / <b>devansh@9579</b></span>
                    </div>

                    <button
                      onClick={async () => {
                        if (!loginAdminEmail || !loginAdminPassword) {
                          showNotification('⚠️ Please enter your credentials.');
                          return;
                        }
                        try {
                          const db = getDb();
                          const { doc, getDoc, collection, getDocs, query, where, setDoc } = await import('firebase/firestore');
                          
                          const enteredEmail = loginAdminEmail.trim().toLowerCase();
                          const enteredPassword = loginAdminPassword.trim();
                          
                          let matched = false;
                          let adminData: any = null;

                          // 1. Emergency hardcoded fallback check (always works, even offline)
                          if (enteredEmail === 'devansh@parva.com' && enteredPassword === 'devansh@9579') {
                            matched = true;
                            adminData = { username: 'devansh@parva.com', password: 'devansh@9579', isMaster: true };
                            // Try to auto-seed in background if possible
                            try {
                              const masterAdminRef = doc(db, 'admins', 'master_admin');
                              setDoc(masterAdminRef, adminData).catch(() => {});
                            } catch (e) {}
                          }

                          // 2. Direct document check
                          if (!matched) {
                            try {
                              const masterAdminRef = doc(db, 'admins', 'master_admin');
                              const masterAdminDoc = await getDoc(masterAdminRef);
                              
                              if (masterAdminDoc.exists()) {
                                const data = masterAdminDoc.data();
                                if (data?.username?.trim().toLowerCase() === enteredEmail && data?.password?.trim() === enteredPassword) {
                                  matched = true;
                                  adminData = data;
                                }
                              }
                            } catch (dbErr) {
                              console.warn("Failed to check master_admin document:", dbErr);
                            }
                          }

                          // 3. Fallback to query (For secondary admins in the collection)
                          if (!matched) {
                            try {
                              const q = query(
                                collection(db, 'admins'),
                                where('username', '==', enteredEmail),
                                where('password', '==', enteredPassword)
                              );
                              const snap = await getDocs(q);
                              if (!snap.empty) {
                                matched = true;
                                adminData = snap.docs[0].data();
                              }
                            } catch (dbErr) {
                              console.warn("Failed to query admins collection:", dbErr);
                            }
                          }

                          if (matched && adminData) {
                            const adminUserObj = {
                              name: adminData.isMaster ? 'Master Administrator' : 'System Administrator',
                              email: adminData.username,
                              role: adminData.isMaster ? 'master_admin' : 'admin'
                            };
                            
                            setCurrentUser(adminUserObj);
                            localStorage.setItem('parva_user', JSON.stringify(adminUserObj));
                            setIsAdmin(true);
                            setIsMasterAdmin(adminData.isMaster || false);
                            showNotification('👑 Secure Admin Terminal Unlocked!');
                          } else {
                            showNotification('❌ Access Denied. Username/Password not listed in database.');
                          }
                        } catch (err) {
                          console.error(err);
                          showNotification('❌ Secure verification failed.');
                        }
                      }}
                      className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs py-3 rounded-xl transition shadow-md shadow-amber-500/10"
                    >
                      Authenticate Terminal
                    </button>
                  </div>
                )}
              </div>
            </div>
        </div>
      </div>
    );
  }
`;
code = code.replace(targetContent, replacementContent);
fs.writeFileSync('src/App.tsx', code);

// Now to delete lines 2315 to 2668 to remove the duplicate
const lines = code.split('\n');
// We need to find `{!currentUser ? (` in the tab profile area.
const profileStartIdx = lines.findIndex(l => l.includes("TAB: PROFILE"));
if (profileStartIdx > -1) {
    const currentUserIdx = lines.findIndex((l, i) => i > profileStartIdx && l.includes("{!currentUser ? ("));
    if (currentUserIdx > -1) {
        // Find the matching else clause `) : (`
        const elseIdx = lines.findIndex((l, i) => i > currentUserIdx && l.includes(") : ("));
        if (elseIdx > -1) {
            // Remove from currentUserIdx to elseIdx
            lines.splice(currentUserIdx, elseIdx - currentUserIdx + 1);
            
            // Also we need to remove the trailing `)}` that closed the `{!currentUser ? ` expression.
            // But wait, the structure was:
            // {!currentUser ? (
            //     ...
            // ) : (
            //     <div className="space-y-6">
            //     ...
            //     </div>
            // )}
            // So we removed the `{!currentUser ? (` and `) : (`.
            // Now we need to remove the matching `)}` that wraps the whole thing.
            // It's usually a few lines down from the end of the profile tab.
            
            const tabEndIdx = lines.findIndex((l, i) => i > currentUserIdx && l.includes("</div") && lines[i+1] && lines[i+1].includes(")}"));
            if (tabEndIdx > -1) {
                // Remove the `)}` line
                lines.splice(tabEndIdx + 1, 1);
            } else {
                 console.log("Could not find trailing )}")
            }
        }
    }
}

fs.writeFileSync('src/App.tsx', lines.join('\n'));
