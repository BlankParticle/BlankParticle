#version 300 es
precision highp float;
uniform float seconds;
uniform float moonPhase;
uniform float planetSpin;
uniform vec3 nadir;
out vec4 color;

// Scene units are planet radii, +Z points toward the camera.
const vec3 eye = vec3(0., 0., 10.);
const vec3 light = vec3(-.7276, .5821, .3638);
// Circular two-body orbits, with distance in planet radii and time compressed.
const float motionRate = .125;
const float moonOrbit = 1.84;
const float turns = 2.;
const float tilt = .39;
// Kepler's third law: radius scales as period to the power of 2/3.
const float craftOrbit = moonOrbit / pow(turns, 2./3.);
const float moonRadius = .225;
const float miss = 100.;

float hitSphere(vec3 origin, vec3 ray, vec3 center, float radius) {
  vec3 delta = center - origin;
  float t = dot(delta, ray);
  vec3 offset = delta - ray * t;
  float disc = radius * radius - dot(offset, offset);
  return disc < 0. || t < 0. ? miss : t - sqrt(disc);
}

float hash(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec3 x = vec3(1,0,0), y = x.yxz, z = x.yzx;
  return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),
             mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+1.),f.x),f.y),f.z);
}

mat2 rotate(float a) {
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}

vec3 moonPosition(float a) {
  vec3 p = vec3(cos(a), sin(a)*cos(1.24), sin(a)*sin(1.24));
  p.xy = rotate(-.49) * p.xy;
  return p * moonOrbit;
}

float shadow(vec3 p, vec3 center, float radius) {
  vec3 toBody = center - p;
  float along = dot(toBody,light);
  float dist = length(toBody - light * along);
  return along > 0. ? smoothstep(radius - .06, radius + .06, dist) : 1.;
}

// An upper cloud deck shears across the slower bands. The periodic shear
// keeps the texture from stretching indefinitely on a long-running tab.
vec3 weather(vec3 base, vec3 local, float diffuse, float lit) {
  vec3 wind = local;
  wind.xz = rotate(seconds*.20 + .09*sin(local.y*14. + seconds*.31))*wind.xz;
  float vapor = noise(wind*8. + vec3(0.,seconds*.09,0.));
  float wisps = noise(vec3(wind.x*14.,wind.y*37.,wind.z*14.) + vapor*2.);
  float cover = smoothstep(.53,.86,.6*vapor + .4*wisps);
  base = mix(base,vec3(.75,.93,1.)*(.23 + diffuse),cover*.56);

  // Five circulation systems spaced around the globe. Work in each storm's
  // tangent plane so its arms and lightning foreshorten at the limb.
  for (int i=0; i<5; i++) {
    float id = float(i);
    float longitude = id*1.256637 + .26 + .08*sin(seconds*.16+id);
    float latitude = (i == 0 ? -.15 : .32*sin(4.*id+.28)) + .035*sin(seconds*.27+id);
    vec3 east = vec3(cos(longitude),0.,-sin(longitude));
    vec3 center = vec3(sin(longitude)*cos(latitude),sin(latitude),cos(longitude)*cos(latitude));
    if (dot(local,center) < .87) continue;
    vec2 uv = vec2(dot(local,east),dot(local,cross(center,east)));
    uv.y *= 1.35;
    if (i == 0) uv *= .72;
    float r = length(uv);
    float envelope = 1. - smoothstep(.08,.43,r);
    if (envelope <= 0.) continue;

    float spin = latitude > 0. ? 1. : -1.;
    vec2 swirl = rotate(spin*(seconds*.42 + 5.*envelope))*uv;
    float arms = noise(vec3(swirl*10.,id+seconds*.08));
    float detail = noise(vec3(swirl*33.,id+seconds*.18));
    float storm = smoothstep(.31,.76,.72*arms+.28*detail);
    // Wind the brightest cloud tops into two arms around a dark eye.
    vec2 arm = swirl/max(r,.001);
    float spiral = smoothstep(.16,.98,abs(arm.x) + .55*(detail-.5));
    float eyeWall = smoothstep(.012,.052,r);
    float crest = eyeWall*(1.-smoothstep(.055,.31,r));
    vec3 tint = i == 0 ? vec3(1.,.61,.36) : vec3(.58,.83,1.);
    base += tint*crest*(.17+.66*spiral)*(.6+diffuse)*(i == 0 ? 1.3 : .46);
    base *= 1. - envelope*(.13 + .28*(1.-eyeWall));
    base += vec3(.34,.55,.74)*storm*envelope*eyeWall*(.28+.58*diffuse);

    // Short, localized sheet lightning. The discharge moves between cloud
    // pockets, with a faint afterglow and no full-screen brightness change.
    float cycle = (seconds + 4.9*id + 2.2) / 8.3;
    float age = fract(cycle)*8.3;
    if (age < .85) {
      float seed = floor(cycle) + id*17.;
      vec2 strike = .14*vec2(cos(seed*2.4),sin(seed*2.4));
      vec2 delta = uv-strike;
      float pulse = smoothstep(0.,.07,age)*exp(-5.*age);
      pulse += .48*smoothstep(.26,.32,age)*exp(-7.*max(age-.32,0.));
      float haze = exp(-dot(delta,delta)*43.)*(.48+storm);
      float fork = delta.x + .095*(noise(vec3(delta.y*47.,seed,1.))-.5);
      float bolt = (1.-smoothstep(.002,.013,abs(fork)))*(1.-smoothstep(.025,.10,abs(delta.y)));
      base += vec3(.64,.79,1.)*(haze+1.55*bolt)*pulse*envelope*(1.-.6*max(lit,0.));
    }
  }
  return base;
}

// A rippling oval around each magnetic pole. Sample along longitude so
// the fine rays follow the curtain as it moves, without a longitude seam.
vec3 aurora(vec3 local, float lit) {
  vec3 magnetic = local;
  magnetic.yz = rotate(-.08)*magnetic.yz;
  float latitude = abs(magnetic.y);
  if (latitude < .72 || latitude > .99 || lit > .12) return vec3(0.);
  vec2 arc = normalize(magnetic.xz);
  float t = seconds*.12;
  float folds = noise(vec3(arc*4.,t)) + .3*noise(vec3(arc*12.,t*.7));
  float d = latitude - .866 - .078*(folds-.65);
  float rays = noise(vec3(arc*46.,t*2.));
  float veil = exp(-abs(d)*21.) * smoothstep(-.02,.016,d);
  float ribbon = exp(-abs(d)*65.);
  // Broken arcs fade into daylight instead of tracing a continuous neon rim.
  float activity = .35 + .65*smoothstep(.15,.8,noise(vec3(arc*2.3,t)));
  float night = 1.-smoothstep(-.48,.12,lit);
  vec3 glow = mix(vec3(.22,1.,.53),vec3(.68,.21,.34),smoothstep(.012,.075,d));
  return glow*(.38*ribbon + veil*(.17+.62*rays))*activity*night
       * smoothstep(.72,.79,latitude)*(1.-smoothstep(.94,.99,latitude));
}

// Continents stay fixed in planet coordinates as the cloud deck passes over.
vec3 coastline(vec3 ocean, vec3 local, float diffuse, float daylight, float cloudCover) {
  vec3 p = local*2.35 + vec3(2.,4.,7.);
  float hills = noise(p*4.) + .45*noise(p*9.) + .2*noise(p*21.);
  float elevation = noise(p) + .36*noise(p*2.1) + .22*hills - .94;
  if (elevation < -.1) return ocean;
  vec3 shallows = vec3(.07,.74,.78);
  vec3 forest = mix(vec3(.035,.32,.33),vec3(.5,.75,.38),smoothstep(.55,1.17,hills));
  vec3 peaks = mix(vec3(.39,.45,.42),vec3(.9,.95,1.),smoothstep(.25,.38,elevation));
  vec3 land = mix(forest,peaks,smoothstep(.16,.28,elevation));
  land = mix(vec3(.86,.81,.57),land,smoothstep(.0,.033,elevation));
  vec3 ground = mix(shallows,land,smoothstep(-.008,.008,elevation));
  ground = mix(ground*.19 + vec3(.008,.016,.045),ground*(.55+.59*diffuse),daylight);
  float clarity = 1.-.83*smoothstep(.58,.94,cloudCover);
  return mix(ocean,ground,clarity*smoothstep(-.1,-.01,elevation));
}

vec3 surface(vec3 p, vec3 n, vec3 ray, bool isMoon, vec3 moon) {
  float lit = dot(n,light);
  float visibility = isMoon ? shadow(p,vec3(0),1.) : shadow(p,moon,moonRadius);
  float diffuse = smoothstep(-.17, .96, lit) * visibility;
  float rim = pow(clamp(1. + dot(n,ray),0.,1.), 3.);
  vec3 local = n;
  local.xy = rotate(-tilt)*local.xy;
  local.xz = rotate(isMoon ? seconds*.28*motionRate : planetSpin)*local.xz;
  if (isMoon) {
    float rocks = noise(local*5.)*.7 + noise(local*13.)*.3;
    vec3 lava = mix(vec3(.56,.09,.085), vec3(1.,.36,.065), smoothstep(-.4,.42,lit)*visibility);
    return mix(lava,vec3(1.,.89,.45),diffuse*diffuse) * (.8 + .35*rocks) + rim*.18;
  }
  // Advect the main cloud deck separately from the storms and high wisps.
  // Bounded shear keeps the edges of adjacent jet streams from stretching.
  vec3 deck = local;
  float jet = .12*sin(local.y*10. + seconds*.38);
  deck.xz = rotate(seconds*.104 + jet)*deck.xz;
  float turbulence = noise(deck*4.) + .45*noise(deck*11.) + .18*noise(deck*27.);
  float latitude = local.y + .105*turbulence;
  float cloud = noise(vec3(deck.x*3.,latitude*26.,deck.z*3.)) + .28*sin(latitude*31.);
  float bands = clamp(.65*cloud + .4*turbulence,0.,1.);
  vec3 blue = mix(vec3(.045,.11,.54),vec3(.11,.44,1.),smoothstep(-.24,.65,lit)*visibility);
  blue = mix(blue,vec3(.68,.97,1.),diffuse*diffuse);
  blue *= .63 + bands*.64;
  blue += (.06 + .32*diffuse)*smoothstep(.69,.9,bands)*vec3(.52,.82,1.);
  blue *= .45 + .55*smoothstep(-.65,.15,lit);
  blue = coastline(blue,local,diffuse,smoothstep(-.32,.38,lit)*visibility,bands);
  blue = weather(blue,local,diffuse,lit);
  blue += aurora(local,lit);
  return blue + rim * vec3(.16,.32,.67) * (.5 + diffuse);
}

// Quantize the fully shaded image with a 4x4 ordered dither at native pixel resolution.
vec3 pixelFilter(vec3 rgb) {
  const int bayer[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
  ivec2 cell = ivec2(gl_FragCoord.xy * .5) % 4;
  float threshold = (float(bayer[cell.y*4+cell.x]) + .5)/16.;
  return floor(clamp(rgb,0.,1.) * 9. + threshold)/9.;
}

// Soft band edges keep the narrow divisions visible at grazing angles.
float band(float r, float inner, float outer, float feather) {
  return smoothstep(inner-feather,inner+feather,r) * (1.-smoothstep(outer-feather,outer+feather,r));
}

// One continuous disk with a translucent inner edge and a narrow dark division.
vec4 rings(vec3 q, float r, vec3 moon) {
  float disk = band(r,1.28,1.725,.018);
  float belt = band(r,1.33,1.50,.035);
  float division = band(r,1.50,1.526,.009);
  float outer = smoothstep(1.52,1.55,r);
  float grain = noise(vec3(r*83.,0.,0.));
  float stripes = .55 + .45*cos(r*109. + grain*3.);
  float density = disk * (.38 + .40*smoothstep(1.28,1.36,r) + .16*belt + .06*stripes);
  density *= 1. - .48*division;
  vec3 ice = mix(vec3(.27,.43,.94),vec3(.84,.96,1.),.45*grain+.35*stripes+.24*belt);
  ice = mix(ice,vec3(1.,.81,.53),band(r,1.438,1.49,.018)*.8);
  ice = mix(ice,vec3(.19,.28,.73),.46*division + .24*outer + .45*smoothstep(1.69,1.73,r));

  // Six minutes per revolution. Rotate the grains, not the disk's orientation.
  vec2 plane = vec2(dot(q.xy,vec2(.925,.38)),q.z*1.08);
  plane = rotate(-seconds * 6.283185 / 360.) * plane;
  float fleck = smoothstep(.79,.95,noise(vec3(plane*39.,2.)));
  ice += fleck*.32;
  ice *= .48+.52*shadow(q,vec3(0),1.)*shadow(q,moon,moonRadius);
  return vec4(pixelFilter(ice)*density,density);
}

// Spacecraft model in local coordinates. Mirror the two solar wings about the bus.
float boxDistance(vec3 p, vec3 halfSize) {
  vec3 d = abs(p)-halfSize;
  return length(max(d,0.)) + min(max(d.x,max(d.y,d.z)),0.);
}

vec2 spacecraft(vec3 p, mat2 panelFrame) {
  p.x = abs(p.x);
  float foil = boxDistance(p,vec3(.222,.219,.195))-.018;
  float metal = min(boxDistance(p,vec3(.49,.032,.032)),
                    boxDistance(p,vec3(.248,.155,.215)));
  // Recessed optical instrument with a silver collar.
  vec2 lens = vec2(length(p.xy),p.z);
  metal = min(metal,max(lens.x-.135,abs(lens.y-.24)-.052));
  metal = min(metal,max(length(p.xz)-.052,abs(p.y-.28)-.085));
  vec2 hit = vec2(foil,0.);
  if (metal < hit.x) hit = vec2(metal,1.);
  float glass = max(lens.x-.105,abs(lens.y-.29)-.01);
  if (glass < hit.x) hit = vec2(glass,2.);
  // Concave reflector and feed on a short mast.
  vec3 dish = p-vec3(0.,.36,0.);
  dish.yz = rotate(-1.32)*dish.yz;
  float bowl = max(abs(length(dish-vec3(0.,.30,0.))-.30)-.016,dish.y-.10);
  float feed = max(length(dish.xz)-.014,abs(dish.y-.11)-.11);
  float antenna = min(bowl,min(feed,length(dish-vec3(0.,.22,0.))-.04));
  if (antenna < hit.x) hit = vec2(antenna,4.);
  p.yz = panelFrame*p.yz;
  float wing = boxDistance(p-vec3(.73,0.,0.),vec3(.37,.19,.022));
  if (wing < hit.x) hit = vec2(wing,3.);
  return hit;
}

// The spacecraft flies inside the inner edge of the rings.
const float craftScale = .29;
mat3 craftFrame() {
  vec3 inward = nadir;
  inward.xy = rotate(tilt)*inward.xy;
  // Yaw-steer around the nadir-pointing lens (+Z) so the hinge axis
  // stays perpendicular to sunlight. The sun lies outside this orbit plane.
  vec3 boom = normalize(cross(light,inward));
  return mat3(boom,cross(inward,boom),inward);
}

float satellite(vec3 ray, mat3 frame, out vec3 rgb) {
  vec3 center = -craftOrbit*frame[2];
  float entry = hitSphere(eye,ray,center,1.14*craftScale);
  if (entry == miss) return miss;
  mat3 toCraft = transpose(frame);
  // Hinged wings track the sun independently of the camera.
  vec3 sun = toCraft*light;
  vec2 panelNormal = normalize(sun.yz);
  mat2 panelFrame = mat2(panelNormal.y,panelNormal.x,-panelNormal.x,panelNormal.y);
  vec3 start = toCraft*(eye+entry*ray-center)/craftScale;
  vec3 direction = toCraft*ray;
  float t = 0.;
  for (int i=0; i<48; i++) {
    vec3 p = start+t*direction;
    vec2 hit = spacecraft(p,panelFrame);
    if (hit.x < .005) {
      vec2 e = vec2(.005,0.);
      vec3 normal = normalize(vec3(
        spacecraft(p+e.xyy,panelFrame).x-spacecraft(p-e.xyy,panelFrame).x,
        spacecraft(p+e.yxy,panelFrame).x-spacecraft(p-e.yxy,panelFrame).x,
        spacecraft(p+e.yyx,panelFrame).x-spacecraft(p-e.yyx,panelFrame).x));
      float visibility = shadow(center,vec3(0),1.);
      float diffuse = max(0.,dot(normal,sun))*visibility;
      float shine = pow(max(0.,dot(normal,normalize(sun-direction))),20.);
      vec3 base = vec3(.78,.84,.97);
      if (hit.y == 0.) base = vec3(1.,.65,.16)*(.8+.55*noise(p*43.));
      if (hit.y == 2.) base = mix(vec3(.025,.05,.18),vec3(.19,.84,1.),smoothstep(.025,.105,length(p.xy)));
      if (hit.y == 3.) {
        p.yz = panelFrame*p.yz;
        vec2 uv = vec2((abs(p.x)-.36)/.74,p.y/.38+.5);
        vec2 grid = abs(fract(uv*vec2(6.,3.))-.5);
        float edge = max(abs(uv.x-.5),abs(uv.y-.5));
        if (edge < .46) {
          base = mix(vec3(.07,.15,.52),vec3(.16,.52,.98),uv.y);
          base += .37*smoothstep(.39,.49,max(grid.x,grid.y));
        }
      }
      if (hit.y == 4.) base = vec3(1.,.98,.92);
      rgb = base*(vec3(.36,.39,.55)+.84*diffuse)+.38*shine*visibility;
      return entry + t*craftScale;
    }
    t += hit.x;
    if (t > 2.28) break;
  }
  return miss;
}

// Wide-angle view from the front of the optical instrument. Local +Z is
// the lens axis, so screen right is -X when looking along that axis.
vec3 downlink(mat3 frame, vec3 moon, vec2 uv) {
  vec3 origin = frame[2]*(.30*craftScale-craftOrbit);
  vec3 ray = frame*normalize(vec3(-uv.x,uv.y,.50));
  float t = hitSphere(origin,ray,vec3(0),1.);
  if (t == miss) return vec3(.025,.06,.12);
  vec3 p = origin+t*ray;
  // Expose the full RGB image so the feed preserves the surface colors.
  vec3 image = surface(p,normalize(p),ray,false,moon);
  float exposure = mix(2.8,1.,smoothstep(-.55,.35,dot(-frame[2],light)));
  return image*exposure*(1.-.14*dot(uv,uv));
}

void main() {
  vec3 ray = normalize(vec3(gl_FragCoord.xy * .5 - vec2(151.,167.), -742.5));
  vec3 moon = moonPosition(moonPhase);
  mat3 frame = craftFrame();
  if (gl_FragCoord.x >= 384. && gl_FragCoord.y < 122.) {
    // Cut the glass itself, including the image, rather than framing it.
    vec2 panel = gl_FragCoord.xy - vec2(492.,61.);
    vec2 edge = vec2(108.,61.) - abs(panel);
    float cut = panel.x*panel.y < 0. ? 22. : 10.;
    // Blend the diagonal cuts into the straight edges with a soft radius.
    float side = min(edge.x,edge.y);
    float diagonal = (edge.x+edge.y-cut)*.7071;
    float blend = max(6.-abs(side-diagonal),0.);
    float bevel = min(side,diagonal)-blend*blend/24.;
    if (bevel < 0.) { color = vec4(0.); return; }
    vec3 feed = downlink(frame,moon,panel/108.);
    float glint = 1.-smoothstep(0.,44.,abs(panel.x-.47*panel.y+65.));
    feed += vec3(.07,.10,.12)*glint;
    float shine = .48 + .28*panel.y/61. - .18*panel.x/108.;
    feed = mix(feed,vec3(.75,1.,1.),shine*(1.-smoothstep(0.,3.,bevel)));
    float alpha = smoothstep(0.,1.75,bevel);
    color = vec4(feed*alpha,alpha);
    return;
  }
  float planetHit = hitSphere(eye,ray,vec3(0),1.);
  float moonHit = hitSphere(eye,ray,moon,moonRadius);
  float nearest = min(planetHit,moonHit);
  vec3 rgb = vec3(0.);
  vec3 craft;
  float craftHit = satellite(ray,frame,craft);
  if (craftHit < nearest) {
    nearest = craftHit;
    rgb = craft;
  } else if (nearest < miss) {
    vec3 p = eye + nearest * ray;
    bool isMoon = moonHit < planetHit;
    vec3 normal = normalize(isMoon ? p - moon : p);
    rgb = surface(p,normal,ray,isMoon,moon);
  }

  color = vec4(pixelFilter(rgb), nearest < miss ? 1. : 0.);
  if (planetHit == nearest) {
    // Project the ray onto the atmospheric shell. Vary its thickness with
    // rotating high clouds, and keep the haze out of the pixel quantizer.
    vec3 tangent = eye - dot(eye,ray)*ray;
    float altitude = length(tangent) - 1.;
    if (altitude > -.12 && altitude < .18) {
      vec3 wind = normalize(tangent);
      float sun = smoothstep(-.8,.7,dot(wind,light));
      wind.xy = rotate(-tilt)*wind.xy;
      wind.xz = rotate(planetSpin + seconds*.20)*wind.xz;
      float clouds = noise(wind*8.) + .5*noise(wind*19.);
      float height = .022 + .022*clouds;
      float glow = exp(-abs(altitude)/height);
      vec3 sky = mix(vec3(.19,.36,.94),vec3(.67,.96,1.),sun);
      if (nearest == miss) {
        float alpha = glow * (.47 + .36*sun) * (1. - smoothstep(.12,.18,altitude));
        color = vec4(sky * alpha, alpha);
      } else {
        float scatter = glow * (.45 + .16*sun) * smoothstep(-.12,-.04,altitude);
        color = vec4(mix(color.rgb, sky, scatter),1.);
      }
    }
  }

  // Composite only the part of the tilted disk in front of the closest body.
  vec3 axis = normalize(vec3(-.38,.925,.39));
  float ringHit = -dot(eye,axis)/dot(ray,axis);
  vec3 q = eye + ringHit * ray;
  float r = length(q);
  if (ringHit > 0. && ringHit < nearest && r > 1.26 && r < 1.75) {
    vec4 dust = rings(q,r,moon);
    color = dust + color*(1.-dust.a);
  }
}
