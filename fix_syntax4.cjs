const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const bad = `                              />
                            </div>
                          </div>

                            </div>
                          </div>

                          {/* Service Occasions */}`;

const good = `                              />
                            </div>
                          </div>

                          {/* Service Occasions */}`;

code = code.replace(bad, good);
fs.writeFileSync('src/App.tsx', code);
