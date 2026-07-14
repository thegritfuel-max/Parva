const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Remove category restriction for founder
code = code.replace(/founderName: adminVendorCategory === 'Event Planner' \? \(adminVendorFounder \|\| 'Aditya Deshmukh'\) : undefined/g, "founderName: adminVendorFounder");
code = code.replace(/experience: adminVendorCategory === 'Event Planner' \? \(adminVendorExperience \|\| '10 Years'\) : undefined/g, "experience: adminVendorExperience");
// Wait, I need to check where `founder:` is used. Wait, I see `founder:` in line 3640. And `founderName:` in line 3677.
code = code.replace(/founder: adminVendorCategory === 'Event Planner' \? \(adminVendorFounder \|\| 'Aditya Deshmukh'\) : undefined/g, "founderName: adminVendorFounder");

// 2. Change video to allow multiple comma separated
code = code.replace(/videos: adminVendorVideoUrl \? \[adminVendorVideoUrl\] : \[\]/g, "videos: adminVendorVideoUrl ? adminVendorVideoUrl.split(',').map(v => v.trim()).filter(Boolean) : []");

// 3. Admin Vendor random ID
code = code.replace(/id: \`v-custom-\$\{Date\.now\(\)\}\`/g, "id: `V-${Math.random().toString(36).substring(2, 9).toUpperCase()}-${Date.now().toString().slice(-4)}`");

// 4. Vendor own profile multiple video links
code = code.replace(/const \[vendorEditVideos, setVendorEditVideos\] = useState<string\[\]>\(\[\]\);/g, "const [vendorEditVideos, setVendorEditVideos] = useState<string>('');");
// Actually, let's just make vendorEditVideos a single string that they enter comma separated, or add a state if it doesn't exist.

fs.writeFileSync('src/App.tsx', code);
console.log("Replaced basics");
