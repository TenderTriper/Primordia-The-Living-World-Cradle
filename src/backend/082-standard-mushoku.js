
// The standard map of this world: its places, see 082-standard.js. New places come in with tools/make-standard.mjs; the rest is corrected by hand.
const STANDARD_MUSHOKU = `first 351
16 The Six-Faced World|0|nation|land|aka World of Mushoku Tensei; Mushoku Tensei|listed
 17 The Void World (centre)|0|nation|land|listed
  0 The Human World|1 world|nation|land|aka Six-Faced World|id human world
   1 Central Continent|2 continent|nation|land
    18 Asura Kingdom|3 nation|nation|land|aka Asura|level Western Zone
     140 Ars|4 location|capital|town|level King's Region|ground hill wall
      238 The Silver Palace|5 spot|castle|house
       322 Interior|5 spot|castle|-|as throne|floor 0
       328 The Grand Banquet Hall|5 spot|castle|-|as dining|floor 0|later
      240 The Asura Royal Academy|5 spot|school|-
      241 Water God Style Headquarters|5 spot|manor|-
      257 The Great Coliseum|5 spot|arena|-
      258 The Temples of Saint Milis|5 spot|temple|-
      259 The Grand Market & Trading Houses|5 spot|market|-
      263 Ariel National University|5 spot|school|-|later
      268 The Notos Townhouse|5 spot|manor|-
      269 The Boreas Townhouse|5 spot|manor|-
      270 The Golden Lion Inn|5 spot|inn|-
      271 The Grand Cathedral|5 spot|temple|-
      273 The Coliseum Undercroft|5 spot|arena|-
     142 Citadel of Roa|4 location|city|village|aka Roa; Fortress City of Roa|level Fittoa Region|ground town2 wall
      251 The Boreas Mansion|5 spot|manor|-|as mansion
     143 Buena Village|4 location|village|village|aka Buena; Village of Buena|level Fittoa Region|ground town
      249 The Greyrat Family Home|5 spot|village|-|as home
      250 Sylphiette's Home|5 spot|village|-|as home|ground hill
      262 Sylphie's Hill|5 spot|forest|-|as tree|ground hill
     146 Wieden|4 location|village|land|level Fittoa Region|with 142
     132 The Fittoa Region|3 region|nation|land|ground hill|with 142 143 146 148
      278 the Reconstruction Camps|0|place|camp|at 300 344 0 deep|listed
       279 the Search Boards|5 exact spot|road|-|as path
     133 The King's Region|3 region|nation|land|with 140
     134 The Milbots Region|3 region|nation|land
      242 Caskhold|4 location|village|-|at 332 590 0 deep
     135 The Donati Region|3 region|nation|land
      243 Ironvale|4 location|village|-|at 178 371 0 deep
     136 The Wishiru Region|3 region|nation|land
      244 Southgate|4 location|village|-|at 369 674 0 deep
     148 The Fittoa Refugee Camp|4 location|camp|-|level Fittoa Region
     153 The Grand Highway|4 route|road|-
     155 The Succession War|4 event|place|-|later|with 156
      349 The Grand Banquet Hall|5|place|-|listed|id human world > central continent > asura kingdom > succession war > stub grand banquet hall
      350 The Silver Palace|5|castle|-|listed|id human world > central continent > asura kingdom > succession war > stub silver palace
     156 The Road to Asura|4 route|road|-|later
     164 The Reconstruction|4 location|place|-|level Fittoa Region
    19 The Magic Triumvirate|3 bloc|nation|land|level Northern Zone|with 20 21 22
    26 The Conflict Zone|3 bloc|nation|land|aka Strife Zone; Conflict Area|level Southern Zone
     224 Markien Mercenary Country|4|nation|land|listed
      225 Sellsword's Rest|4 location|city|-
      247 Ironpay|4 location|village|-
     226 HammerPolka|4|nation|land|listed
      227 Hammerhold|4 location|city|-
     228 Dikuto Kingdom|4|nation|land|listed
      229 Dikuto Keep|4 location|castle|-
     230 Broze Empire|4|nation|land|listed
      231 Brozehal|4 location|city|village|ground town2 wall
       331 The Imperial Palace|5 spot|castle|-
     232 Gardenia Kingdom|4|nation|land|listed
      233 Verdance|4 location|city|-|ground wall
      248 The Breadfields|4 location|farm|-
     234 Nekrina Kingdom|4|nation|land|listed
      235 Nekrina Hollow|4 location|city|-
     154 The Frontlines|4 location|camp|-
     158 Gallows Field|4 location|ruin|-
     159 Fort Redoubt|4 location|castle|-|ground river
     160 The Ashen March|4 location|ruin|-
     161 Coppervale|4 location|mine|-
     162 Refuge Row|4 location|village|-
     163 The Bonecart Road|4 route|road|-
     165 Widow's Crossing|4 location|village|-|ground river
     166 Mercenary's Bounty|4 location|village|-
     174 Truce Hollow|4 location|village|-
     176 A Mercenary Camp|4 location|camp|-|any
    20 Kingdom of Ranoa|3 nation|nation|land|aka Ranoa; Ranoa Kingdom; Magic Kingdom of Ranoa|level Northern Zone|ground snow
     141 Magic City of Sharia|4 location|city|town|aka Sharia; City of Sharia; Magic City Sharia|ground wall snow
      239 Ranoa Magic Academy|5 spot|school|estate|aka Ranoa University of Magic; University of Magic; Magic University; Ranoa Magic University; Magic Academy|ground wall snow
       310 The Training Hall|5 spot|arena|-|as arena
       311 The Special Students' Classroom (third floor, rear)|5 spot|manor|-|as wing|floor 3
       312 The Library (separate guarded building)|5 spot|tower|-|as tower
       313 The Girls' Dormitory|5 spot|inn|-|as inn
       320 The Research Rooms|5 spot|manor|-|as wing
       321 The Dormitories|5 spot|city|-|as row
       323 The Cafeteria|5 spot|manor|-|as hall
       324 The Principal's Office|5 spot|manor|-|as wing
       325 The Student Council Room|5 spot|manor|-|as hall
       326 The Infirmary|5 spot|village|-|as home
       327 The Training Grounds & School Yard|5 spot|camp|-|as yard
       329 The Magic Armor Workshop|5 spot|shop|-|as forge|later
       330 The Alchemy Wing|5 spot|manor|-|as wing
      253 The Magicians' Guild Headquarters|5 spot|shop|-
      236 The Neris Magical Implements Workshop|5 spot|shop|-
      254 The Adventurers' Guild Branch|5 spot|shop|-|level Lodging District|ground snow
      255 The Slave Markets|5 spot|market|-|level Commerce District
      237 Anti-Hitogami Headquarters|5 spot|manor|house|level Suburbs|ground snow|later
       314 The Teleportation Basement|5 spot|place|-|as vault|floor -1|later
      252 Rudeus's Home|5 spot|village|-|aka Rudeus's House|level Lodging District
      256 The Rude Mercenary Company HQ|5 spot|manor|-
      261 The Orsted Corporation Office|5 spot|manor|-|later
      264 Zanoba's Doll Company|5 spot|shop|-
      265 The Snowdrop Tavern|5 spot|inn|-|level Lodging District
      266 Bookbinders' Row|5 spot|road|-|level Student District
      267 The Bathhouse|5 spot|heal|-|level Lodging District
      272 The Town Square|5 spot|market|-|ground snow
      277 The Greyrat Residence|5 spot|manor|house|aka Greyrat House; Greyrat Home; Greyrat Manor|ground snow
       315 The Doll's Corner|5 spot|place|-|as doll|floor 0
       316 Zenith's Room|5 spot|place|-|as bed|floor 0
       317 Aisha's Study|5 spot|place|-|as study|floor 1
       318 The Family Hearth (dining hall & living room)|5 spot|place|-|as living|floor 0
     169 Ranoa City|4 location|city|-
    21 Duchy of Neris|3 nation|nation|land|aka Neris|level Northern Zone|ground snow
     145 Gyuranza|4 location|city|-
     340 The Neris Magical Implements Workshop|4|shop|-|listed|id human world > central continent > duchy of neris > stub neris magical implements workshop
     167 Emberforge|4 location|mine|-
    22 Duchy of Basherant|3 nation|nation|land|aka Basherant|level Northern Zone|ground snow
     144 Rosenburg|4 location|city|village|ground town2 snow|way northern lake forest
      345 Lake Cucuru|5|lake|-|as pool|listed|id human world > central continent > duchy of basherant > rosenburg > stub lake cucuru
      346 The Galgua Ruins|5|ruin|-|as ruin|listed|id human world > central continent > duchy of basherant > rosenburg > stub galgua ruins
      347 Ilbron Cave|5|cave|-|as pit|listed|id human world > central continent > duchy of basherant > rosenburg > stub ilbron cave
      348 Trier Forest|5|forest|-|as grove|listed|id human world > central continent > duchy of basherant > rosenburg > stub trier forest
      260 The Guildhall & Inns|5 spot|inn|-|as inn|ground snow
     147 Pipin|4 location|city|-
     168 The Arcanum|4 location|tower|-|ground wall
     170 Basher|4 location|city|-
    23 Kingdom of Biheiril|3 nation|nation|land|aka Biheiril|level Northern Zone|with 38
     341 First City|4|city|-|listed|id human world > central continent > kingdom of biheiril > stub first city
     342 Second City|4|city|-|listed|id human world > central continent > kingdom of biheiril > stub second city
     343 Third City|4|port|-|at 842 271 8 ?|listed|id human world > central continent > kingdom of biheiril > stub third city
     149 The Superd Village|4 location|village|-|level hidden forest
     157 The Final Battle|4 event|place|-|later
    24 The Holy Land of Swords|3 territory|nation|land|aka Holy Land of the Sword; Sword Sanctum|level Northern Zone|ground snow
     177 The Sword God Dojo|5 spot|temple|-|ground snow
     274 the Sword God's Keep|0|castle|estate|aka Sword God's Keep|ground snow wall|listed
      275 Dueling Grounds|5 exact spot|camp|-|as yard|ground snow
      276 the Blade Hall|5 exact spot|manor|-|as hall
    25 The King Dragon Realm|3 nation|nation|land|aka King Dragon Kingdom; Dragon King Realm|level Southern Zone
     137 The Shirone Kingdom|3 nation|nation|land|aka Shirone
      223 Latakia|4 location|city|village|ground town2 wall
       319 The Shirone Royal Palace|5 spot|castle|-
     138 The Kikka Kingdom|3 nation|nation|land
      245 Oilhaven|4 location|city|-|ground canals
     139 The Sanakia Kingdom|3 nation|nation|land
      246 Sanaka|4 location|city|-
     172 Dragonspire|4 location|capital|-
     175 The Border Keep|4 location|castle|-
    27 Kingdom of Toile|3 nation|nation|land|level Northern Zone
     171 Toilberg|4 location|city|-|ground wall
    28 The Bista Kingdom|3 nation|nation|land|level Southern Zone
     173 Bistaford|4 location|city|-|ground river
    29 The Shirone Republic|3 nation|nation|-|level former Shirone Kingdom|later
    30 Caerleon|4 location|village|-|level Northern Zone
    31 Lumen Forest|4 location|forest|-|level Northern Zone
    32 Wyrm's Whiskers|4 location|forest|-|level Northern Zone
    33 Forest of Hail|4 location|forest|-|level Northern Zone
    34 The Galgua Ruins|4 location|ruin|-|level Northern Zone|ground snow
     344 two days south of Rosenburg|5|place|-|listed|id human world > central continent > galgua ruins > stub two days south of rosenburg
    35 Lake Cucuru|4 location|lake|-|level Northern Zone
    36 Ilbron Cave|4 location|cave|-|level Northern Zone
    37 Trier Forest|4 location|forest|-|level Northern Zone|ground snow
    38 Onigashima|4 location|island|-|level Northern Zone
    39 Dragon God's Hole|4 location|cave|-|level central highlands, east of Fittoa
    40 The Dense Forest Area|4 location|forest|-|level Southern Zone
    41 East Port|4 location|port|-|level southern coast
    42 The Dragon King Mountain Range|4 location|mountain|-|level Southern Zone
    43 The Ogre God's Isles|4 location|island|-|level archipelago south of Biheiril
    44 Frostmarket|4 location|village|-|level Northern Zone
    45 The Rime Barrows|4 location|ruin|-|level Northern Zone|ground snow
    46 Coldhearth|4 location|village|-|level Northern Zone|ground snow
    47 The Frozen Waste|4 location|desert|-|level Northern Zone|ground snow
    48 Snowpeak Monastery|4 location|temple|-|level Northern Zone
    49 The Triumvirate Border Fort|4 location|castle|-|level Northern Zone|ground snow
    50 A Trapper's Village|4 location|village|-|level Northern Zone|ground snow|any
    150 Red Wyrm Mountains|0|mountain|land|listed
     151 The Upper Jaw|4 location|castle|-
     152 The Lower Jaw|4 location|castle|-
   11 Demon Continent|2 continent|nation|land
    52 Biegoya Region|3 region|nation|land
     180 Rikarisu|4 location|city|town
      284 Castle Kishirisu|5 spot|castle|-
      292 The Adventurers' Guild & Inn|5 spot|inn|-
      300 The Market Quarter|5 spot|market|-
      301 The Shrine of Kishirika|5 spot|temple|-
     181 Migurd Village|4 location|village|village|ground waste poor
      291 Roxy's Family Home|5 spot|village|-
      306 The Elders' Hall|5 spot|manor|-|as hall
     182 The Petrified Forest|4 location|forest|-
    53 Gaslow Region|3 region|nation|land
     183 Fort Necross|4 location|castle|-
     206 The Sokasu Caves|4 location|cave|-
    55 Southern Region|3 region|nation|land
     184 Wind Port|4 location|port|village|ground town waste sea90
      197 The Ferry Docks|5 spot|port|-|ground sea-1
      295 The Docks & Guild|5 spot|port|-|ground sea-1
    78 Kurasuma|4 location|port|village|ground town waste sea225
     215 The Docks|5 spot|port|-|ground sea-1
    56 Vorga Territory|3 region|nation|land
     190 Draska|4 location|village|-
    57 Ashenfell|3 region|nation|land|with 56
     178 The Ashen Hall|4 exact spot|castle|-|at 1311 259 15 deep
     179 Greymarket|4 exact spot|market|-
    60 Grozka's Dominion|3 region|nation|land
     193 Fangmoot|4 location|village|-
    61 Nel-Vash Territory|3 region|nation|-
    62 Ozzgar's March|3 region|nation|land
     194 Coingate|4 location|village|-
    66 Yhema Territory|3 region|nation|land
     205 Yhema's Hearth|4 location|village|-|ground sea-1
    67 Duruk's Pits|3 region|nation|land
     195 Slagmouth|4 location|mine|-
    69 Skarn's Hold|3 region|nation|land
     203 Grimwatch|4 location|castle|-|ground wall
    70 Vhalzek Territory|3 region|nation|land
     219 The Whisper-Court|5 spot|tower|-
    73 Molhaar Territory|3 region|nation|-
    58 The Glasswind Barrens|3 region|desert|-
    54 Babynos Region|3 region|nation|-
    59 The Unclaimed Wastes|3 region|desert|-
    64 The Widowed Waste|3 region|desert|land
     207 The Old Lord's Hall|4 location|ruin|-
    68 The Silent Span|3 region|place|-
    71 The Ossuary Flats|3 region|desert|-|ground sand
    72 The Emberwastes|3 region|place|-
    74 The Screaming Dunes|3 region|desert|-|ground sand
    85 The Demon Road|4 route|road|-
    107 Grask|4 location|village|village|ground town waste poor
     218 The Free Market|5 spot|market|-
    115 The Great Bridge|4 location|road|-
    126 A Hamlet|4 location|village|-|any
   12 Millis Continent|2 continent|nation|land
    63 The Holy Country of Millis|3 nation|nation|land|aka Holy Country of Milis; Millis Holy Country; Holy Kingdom of Millis|level Southern Half|with 80 81
     185 Millishion|4 location|capital|town|aka Holy City of Millishion; Holy Capital Millishion|ground river wall
      285 The White Palace|5 spot|castle|house
       334 Interior|5 spot|castle|-|as throne|floor 0
      286 The Great Church|5 spot|temple|house|aka Millis Grand Church
       332 The Papal Nave|5 spot|temple|house|as altar|floor 0
        339 The Relic Bounty Hall|5 spot|temple|-|as altar|floor 0
       333 Interior|5 spot|temple|-|as hall|floor 0
       335 The Papacy under Cliff|5 spot|mountain|-|as office|floor 1|later
       336 The Undercroft|5 spot|cave|-|as vault|floor -1
       338 Relic Halls|5 exact spot|temple|-|as archive|floor 0
      287 The Seven Magic Towers|5 spot|tower|-
      290 The Adventurers' Guild Main HQ|5 spot|shop|-|level Adventurers' District
      288 The Orphanage|5 spot|manor|-|level Residential District
      293 House Latreia|5 spot|manor|-|level Holy District
      296 The Adventurers' District|5 spot|city|-
      297 The Holy District|5 spot|temple|-
      298 The Residential District|5 spot|city|-
      299 The Commercial District|5 exact spot|market|-|aka Commercial District
      302 The Grand Bazaar|5 spot|market|-|level Commercial District
      303 The Temple Knights' Barracks|5 spot|temple|-|level Holy District
      304 The Seminary|5 spot|school|-|level Holy District
      305 The Beast Race Envoy House|5 spot|manor|-
      308 The Papal Palace|5 spot|castle|-|level Holy District
      309 The Pilgrim Gate|5 spot|road|-
     201 Pilgrim's Rest|4 location|village|-
     202 Saint's Ford|4 location|village|-|ground river
     209 Verdanhollow|4 location|farm|-
    65 The Great Forest|3 territory|nation|land|level Northern Half
     186 Doldia Village|4 location|village|village|aka Dedoldia Village; Village of the Doldia|ground town woods
      282 The Great Tree|5 exact spot|forest|under|aka the Great Tree|as tree
       283 The Sacred Beast's Sanctum (inner roots)|5 spot|temple|-|as altar
      294 The Great Tree & the Cells|5 spot|ruin|-|as ruin
      307 The Sacred Beast Sanctum|5 spot|forest|-|as garden
     187 the Dwarf Blacksmith Town|4 location|mine|-|level Blue Dragon range
     188 Hobbit Territory|4 region|nation|land
      280 Rootwarren|4 location|village|-|at 1469 844 14 deep
      289 The Trade-Post|4 location|market|-|at 1480 825 14 deep
     189 Elf Territory|4 region|nation|land
      281 Silvereave|4 location|village|village|ground woods|at 1591 928 14 deep
       337 The Elder-Tree|5 spot|forest|-|as tree
     198 The Beastmoot|4 location|camp|-
     199 Thornwatch|4 location|castle|-
     200 The Weeping Grove|4 location|forest|-
     204 The Elderwood|4 location|forest|-
     208 Adoldia Village|4 location|village|-
     210 The Canopy-Ways|4 location|forest|-
     214 The Deep-Forge|5 spot|mine|-|level Blue Dragon range|floor -1
    79 Zant Port|4 location|port|village|aka Zanto Port; Saint Port|ground town2 sea270
     212 The Docks|5 spot|port|-|ground sea-1
    80 West Port|4 location|port|village|ground town2 sea180
     216 The Docks|5 spot|port|-|ground sea-1
    81 The Holy Sword Highway|4 location|road|wild
     213 The Waystations|5 spot|inn|-|as inn
    82 The Smugglers' Base|4 location|cave|-|level Great Forest coast, near Zanto Port
    83 The Blue Dragon Mountain Range|4 location|mountain|-
    130 A Wayside Chapel|5 spot|temple|-|any
   13 Begaritto Continent|2 continent|nation|land|aka Begaritt Continent|ground sand
    75 Maze City of Rapan|4 location|city|village|aka Rapan|ground town2 sand
     196 The Labyrinth-Mouth Market|5 spot|market|-|as market
     222 the Ribcage Quarter|5 exact spot|city|-|as row|ground wall
    76 The Teleportation Labyrinth|4 location|cave|under|aka Labyrinth of Teleportation|level north of Rapan
     211 The Seven Floors|5 spot|cave|-|as pit|ground sand
    77 Bazar|4 location|village|-|ground sand
    88 The Desert Crossing|4 route|desert|-|ground sand
    94 Glassreach|4 location|city|-|ground sand
    95 Duneport|4 location|port|-|ground sea-1 sand
    96 The Sunspire Depths|4 location|cave|-|floor 1
    97 Mirage Wells|4 location|village|-|ground sand
    98 The Shattered Spire|4 location|ruin|-|floor 1
    99 Scrivener's Rest|4 location|village|-|ground sand
    100 The Weeping Labyrinth|4 location|cave|-
    101 Kiln Town|4 location|village|-|ground sand
    102 The Bonecrawl|4 location|cave|-|ground wall sand
    108 The Sunken Bazaar|4 location|market|-|floor 1
    109 Ashport|4 location|port|-|ground sea-1
    110 The Glass Sea|4 location|desert|-|ground sand
    111 The Collapsed Ziggurat|4 location|ruin|-
    116 The Mirrored Vault|4 location|cave|-|ground wall
    117 Saltcrust|4 location|village|-|ground sand
    118 The Caravanserai|4 location|inn|-|ground wall sand
    119 The Endless Stair|4 location|cave|-
    120 The Boneyard Oasis|4 location|lake|-|ground sand
    127 A Delvers' Camp|4 location|camp|-|ground sand|any
   14 Divine Continent (the Heaven Continent)|2 continent|nation|land|aka Divine Continent; Heaven Continent
    92 Skyhold|4 location|castle|village|ground town hill
     217 The Barrier-Spire|5 spot|tower|-
    128 The Cliff Shrine|5 spot|temple|-
    93 The Nether King's Labyrinth|4 location|cave|-
    89 The Land-Bridge|4 route|road|-
    114 The Windward Aerie|4 location|village|-
    124 The Windroad|4 location|mountain|-
    125 The Cliff-Ladders|4 location|road|-
   15 The Ringus Sea|2 sea|nation|land
    84 Devil's Cave|4 location|cave|-
    86 The Wind–Zant Crossing|4 route|place|-
    87 The East–West Crossing|4 route|place|-
    90 Coralhome|4 location|city|-
    91 The Tidewatch Shoals|4 location|port|-
    103 Gullhaven|4 location|port|-|ground sea-1
    104 The Kelp Reaches|4 location|forest|-
    105 Stormwall Reef|4 location|ruin|-
    106 The Drowned Spire|4 location|tower|-
    112 The Corsair Anchorage|4 location|port|-
    113 Deepmarket|4 location|market|-
    121 Shellgate|4 location|castle|-
    122 Beaconrock|4 location|tower|-
    123 Old Tethys|4 location|ruin|-
    129 The Pirate Court|5 spot|place|-
    131 A Reef-Shrine|5 spot|temple|-|any
    191 The Pirate Isles|0|island|village|ground town isle|listed
     192 Freeport|4 location|port|-|as pier
    220 the Demon God Labyrinth|0|cave|under|listed
     221 the Reverse Waterfall & the Guardian's Hall|5 exact spot|lake|-
   2 A Village|4 location|village|-|any
   3 Chaos Breaker|2 floating fortress|castle|house|aka Sky Castle; Sky Fortress Chaos Breaker; Floating Fortress Chaos Breaker|level drifts above all continents — no fixed region
    51 Interior Halls|5 spot|castle|-|as throne|floor 0
   4 Monuments of the Seven Great Powers|2 landmarks|place|-|level standing in places across every continent
   5 The Dragon God's Base|5 spot|place|-|level hidden, no fixed region|later
   6 A Wayside Shrine|5 spot|temple|-|any
   7 A Frontier Checkpoint|5 spot|place|-|any
   8 A Roadside Inn|5 spot|inn|-|any
   9 An Adventurers' Guild Branch|5 spot|shop|-|ground sand|any
   10 A Noble Manor|5 spot|manor|-|any`;
