const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const badCode = `                              />
                            </div>
                          </div>
                            </div>
                          </div>

                          {/* Service Occasions */}`;

const goodCode = `                              />
                            </div>
                          </div>

                          {/* Service Occasions */}`;

code = code.replace(badCode, goodCode);

fs.writeFileSync('src/App.tsx', code);
