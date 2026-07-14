const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add adminVendorOccasion state
const adminStateTarget = "const [adminVendorExperience, setAdminVendorExperience] = useState('');";
code = code.replace(adminStateTarget, adminStateTarget + "\n  const [adminVendorOccasion, setAdminVendorOccasion] = useState<string[]>([]);");

// 2. Add adminVendorOccasion into handleEditVendor mapping
const editMappingTarget = "setAdminVendorExperience(v.experience || '');";
code = code.replace(editMappingTarget, editMappingTarget + "\n                                      setAdminVendorOccasion(v.occasion || []);");

// 3. Update creation and edit to use adminVendorOccasion
code = code.replace(/occasion: \[adminVendorCategory\],/g, "occasion: adminVendorOccasion.length > 0 ? adminVendorOccasion : [adminVendorCategory],");
code = code.replace(/services: parsedServices\n                                    \};\n                                  \}/g, "occasion: adminVendorOccasion.length > 0 ? adminVendorOccasion : v.occasion,\n                                      services: parsedServices\n                                    };\n                                  }");

// 4. Reset adminVendorOccasion
const resetTarget = "setAdminVendorExperience('');";
code = code.replace(resetTarget, resetTarget + "\n                              setAdminVendorOccasion([]);");

// 5. Vendor Edit Video logic
const vendorVidStateTarget = "const [vendorEditPhone, setVendorEditPhone] = useState('');";
code = code.replace(vendorVidStateTarget, vendorVidStateTarget + "\n  const [vendorEditVideos, setVendorEditVideos] = useState('');\n  const [vendorEditFounder, setVendorEditFounder] = useState('');\n  const [vendorEditExperience, setVendorEditExperience] = useState('');");

const vendorVidMappingTarget = "setVendorEditPhone(v.phone || '');";
code = code.replace(vendorVidMappingTarget, vendorVidMappingTarget + "\n        setVendorEditVideos((v.videos || []).join(', '));\n        setVendorEditFounder(v.founderName || '');\n        setVendorEditExperience(v.experience || '');");

const vendorVidSaveTarget = "occasion: vendorEditOccasions";
code = code.replace(vendorVidSaveTarget, vendorVidSaveTarget + ",\n                                    videos: vendorEditVideos ? vendorEditVideos.split(',').map(vid => vid.trim()).filter(Boolean) : [],\n                                    founderName: vendorEditFounder,\n                                    experience: vendorEditExperience");

fs.writeFileSync('src/App.tsx', code);
console.log("Updated states for occasion and videos.");
