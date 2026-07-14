const fs = require('fs');
let code = fs.readFileSync('src/components/VendorDetailSheet.tsx', 'utf8');

code = code.replace(/12\+ Years Experience/g, "{vendor.experience || '10+ Years Experience'}");

fs.writeFileSync('src/components/VendorDetailSheet.tsx', code);
