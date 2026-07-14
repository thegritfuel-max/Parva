const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Change founder/experience to be for all categories
code = code.replace(/{adminVendorCategory === 'Event Planner' && \(/, "{(true) && (");

// 2. Add adminVendorOccasion UI
const adminOccasionUI = `                            </div>
                          </div>

                          {/* Service Occasions */}
                          <div>
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase mb-2 block">Service Occasions / Events Handled</label>
                            <div className="flex flex-wrap gap-2">
                              {['Wedding', 'Engagement', 'Birthday', 'Corporate', 'Anniversary', 'Baby Shower', 'Pre-Wedding', 'Other'].map(occ => {
                                const isSelected = adminVendorOccasion.includes(occ);
                                return (
                                  <button
                                    key={occ}
                                    onClick={() => {
                                      setAdminVendorOccasion(prev => 
                                        isSelected ? prev.filter(o => o !== occ) : [...prev, occ]
                                      );
                                    }}
                                    className={\`px-2 py-1 rounded-full text-[10px] font-bold border transition \${isSelected ? 'bg-brand-primary text-white border-brand-primary' : 'bg-gray-50 text-brand-text-secondary border-brand-border'}\`}
                                  >
                                    {occ}
                                  </button>
                                );
                              })}
                            </div>
                          </div>`;
const adminInstaUI = `                              <input
                                type="text"
                                placeholder="e.g. https://instagram.com/..."
                                value={adminVendorInstagram}
                                onChange={(e) => setAdminVendorInstagram(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />
                            </div>
                          </div>`;
code = code.replace(adminInstaUI, adminInstaUI + "\n\n" + adminOccasionUI);

// 3. For Vendor own profile Edit UI, add videos, founderName, experience
const vendorInstaUI = `                              <input
                                type="text"
                                value={vendorEditInsta}
                                onChange={(e) => setVendorEditInsta(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 outline-none font-semibold focus:bg-white"
                              />
                            </div>
                          </div>`;
const vendorExtraUI = `                              <input
                                type="text"
                                value={vendorEditInsta}
                                onChange={(e) => setVendorEditInsta(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 outline-none font-semibold focus:bg-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 mt-3">
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Founder Name</label>
                              <input
                                type="text"
                                value={vendorEditFounder}
                                onChange={(e) => setVendorEditFounder(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 outline-none font-semibold focus:bg-white"
                                placeholder="e.g. Aditya Deshmukh"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Experience</label>
                              <input
                                type="text"
                                value={vendorEditExperience}
                                onChange={(e) => setVendorEditExperience(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 outline-none font-semibold focus:bg-white"
                                placeholder="e.g. 10 Years"
                              />
                            </div>
                          </div>
                          
                          <div className="mt-3">
                            <label className="text-[9px] font-bold text-brand-text-secondary uppercase">Reels & Videos (Comma separated URLs)</label>
                            <input
                              type="text"
                              value={vendorEditVideos}
                              onChange={(e) => setVendorEditVideos(e.target.value)}
                              className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 outline-none font-semibold focus:bg-white"
                              placeholder="https://youtube.com/..., https://instagram.com/reels/..."
                            />
                          </div>`;

code = code.replace(vendorInstaUI, vendorExtraUI);

// 4. Update the Admin vendor Video Url UI to allow multiple
const adminVideoUI = `                              <input
                                type="text"
                                placeholder="e.g. https://youtube.com/..."
                                value={adminVendorVideoUrl}
                                onChange={(e) => setAdminVendorVideoUrl(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />`;
const newAdminVideoUI = `                              <input
                                type="text"
                                placeholder="Multiple URLs, comma separated"
                                value={adminVendorVideoUrl}
                                onChange={(e) => setAdminVendorVideoUrl(e.target.value)}
                                className="w-full bg-gray-50 border border-brand-border rounded-lg px-2 py-1.5 text-xs outline-none"
                              />`;
code = code.replace(adminVideoUI, newAdminVideoUI);

fs.writeFileSync('src/App.tsx', code);
console.log("Updated UI for admin occasion, videos, founder");
