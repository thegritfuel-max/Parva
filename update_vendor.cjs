const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add state
const stateTarget = `const [vendorEditInsta, setVendorEditInsta] = useState('');`;
const stateReplacement = stateTarget + `\n  const [vendorEditOccasions, setVendorEditOccasions] = useState<string[]>([]);`;
code = code.replace(stateTarget, stateReplacement);

// 2. Add to useEffect
const effectTarget = `        setVendorEditInsta(v.instagram || '');`;
const effectReplacement = effectTarget + `\n        setVendorEditOccasions(v.occasion || []);`;
code = code.replace(effectTarget, effectReplacement);

// 3. Add to save function
const saveTarget = `                                    instagram: vendorEditInsta`;
const saveReplacement = saveTarget + `,\n                                    occasion: vendorEditOccasions`;
code = code.replace(saveTarget, saveReplacement);

// 4. Add UI for occasions
const uiTarget = `                          </div>

                          <button
                            onClick={async () => {`;
const uiReplacement = `                          </div>

                          <div>
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase mb-2 block">Service Occasions / Events Handled</label>
                            <div className="flex flex-wrap gap-2">
                              {['Wedding', 'Engagement', 'Birthday', 'Corporate', 'Anniversary', 'Baby Shower', 'Pre-Wedding', 'Other'].map(occ => {
                                const isSelected = vendorEditOccasions.includes(occ);
                                return (
                                  <button
                                    key={occ}
                                    onClick={() => {
                                      setVendorEditOccasions(prev => 
                                        isSelected ? prev.filter(o => o !== occ) : [...prev, occ]
                                      );
                                    }}
                                    className={\`px-3 py-1.5 rounded-full text-[10px] font-bold border transition \${isSelected ? 'bg-brand-primary text-white border-brand-primary shadow-sm' : 'bg-gray-50 text-brand-text-secondary border-brand-border hover:bg-gray-100'}\`}
                                  >
                                    {occ}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <button
                            onClick={async () => {`;
code = code.replace(uiTarget, uiReplacement);

fs.writeFileSync('src/App.tsx', code);
console.log("Updated vendor profile successfully.");
