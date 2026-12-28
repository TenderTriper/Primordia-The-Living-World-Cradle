
// The standard map of this world: its places, see 082-standard.js. New places come in with tools/make-standard.mjs; the rest is corrected by hand.
const STANDARD_REZERO = `first 1093
0 World of Od Lagna|1 the world|nation|land|aka World of Re:Zero; Re:Zero|floor -1|ground sea-1 river hill wall snow sand
 8 Lugunica|2 nation|nation|land|near 10n 12w 9s 98 178|aka Dragon Kingdom of Lugunica; Kingdom of Lugunica; Lugnica; Dragon Kingdom of Lugnica|floor -1|ground canals river hill snow sand
  19 Abiate|3 location|city|village|near 41 36 48 24sw 31|ground town hill
   185 The Coaching Inn|4 exact spot|inn|-|near 186 187
   186 The Market Hall|4 exact spot|market|-|near 185 187|ground hill
   187 The South Gate|4 exact spot|road|-|near 186 185
  20 Aihiya Swamp|3 location|swamp|-|near 9 83 34 36 47 59 116 355
  21 Arlam Village|3 location|village|village|near 35sw 61e 53 56 42 39 38 62|aka Arlam; Irlam Village; Earlham Village; Alam Village|ground woods river
   188 The Elder's House|4 exact spot|village|-|near 189 190
   189 The Lake Bridge|4 exact spot|road|-|near 191 188
   190 The Mansion Road|4 exact spot|road|-|near 188
   191 The Wolgarm Woods|4 exact spot|forest|-|near 189 62
  22 Astrea Domain|3 location|manor|estate|near 30 36|ground hill
   192 Astrea Manor|3 location|manor|estate|near 193|ground hill
    595 The Manor Hall|4 exact spot|manor|-|near 596
    596 The Rose Garden|4 exact spot|forest|-|near 595
   193 Hakuchuri|4 exact spot|city|village|near 192 30|as row|ground town hill
    597 The Earth Dragon Stables|4 exact spot|camp|-|near 599 598|ground hill
    598 The Felt Camp's Lodgings|4 exact spot|inn|-|near 599 597|as inn|ground hill wall
    599 The Market Square|4 exact spot|market|-|near 597 598|ground hill
  23 Augria Sand Dunes|3 location|desert|land|near 43 26w 57|floor -1|ground sand
   194 The Flower Gardens|4 exact spot|desert|-|near 195 196|floor -1|ground sand|at 1655 446 0 deep
   195 Pleiades Watchtower|3 location|tower|house|near 194 196|aka Great Library Pleiades; Pleiades Watch Tower|floor -1|ground sand
    600 Alcyone|4 exact spot|tower|-|near 609 602 603 605 604|as living|floor 1|ground sand
    601 Asterope|4 exact spot|cave|under|near 602 607 608|as store|floor -1
     973 Underground Tunnels|4 exact spot|road|-|near 608|as way|floor -1|ground wall sand
    602 Celaeno|4 exact spot|tower|-|near 600 601|as hall|floor 0|ground sand
    603 Electra|4 exact spot|tower|-|near 606 609 600|as train|floor 3
    604 Flugel's Hidden Sanctum|4 exact spot|tower|-|near 600 605|as study|floor 1|ground wall
    605 The Green Room|4 exact spot|tower|-|near 600 604|as sick|floor 1|ground wall sand
    606 Maia|4 exact spot|tower|-|near 603|as train|floor 4|ground sand
    607 Merope|4 exact spot|cave|-|near 601|as altar|floor -1
    608 Satella's Seal|4 exact spot|temple|-|near 601 973|as altar|floor -1|ground wall
    609 Taygeta|4 exact spot|tower|-|near 603 600 0|as archive|floor 2
   196 The Sand Time|4 exact spot|desert|-|near 194 195|ground sand|at 1665 422 0 deep
  24 Barielle Domain|3 location|manor|land|near 52w 31ne 19e 178w 98sw 96s|ground river
   197 The Abandoned House|4 exact spot|ruin|house|at 916 486 0
    610 The Cellar|4 exact spot|river|-|near 611 612|as store|floor -1|ground wall
    611 The Front Room|4 exact spot|place|-|near 610 612|as living|floor 0
    612 The Overgrown Yard|4 exact spot|place|-|near 610 611|as garden|floor 0
   198 Agante|4 exact spot|village|village|near 199 202 201|ground town wall hill
    613 The Bandit Hall|4 exact spot|manor|-|near 615 614|as hall
    614 The Lookout Rock|4 exact spot|tower|-|near 615 613|ground river
    615 The Smugglers' Market|4 exact spot|market|-|near 613 614
   199 Barielle Manor|4 exact spot|manor|house|near 202 203 204 198
    616 The Courtyard|4 exact spot|place|-|near 619 618|as train|floor 0
    617 Priscilla's Chambers|4 exact spot|place|-|near 619 618|as bed|floor 1
    618 The Servants' Wing|4 exact spot|place|-|near 619 616 617|as beds|floor 0
    619 The Sun Hall|4 exact spot|place|-|near 617 618 616|as quest|floor 0
   200 Coffleton|4 exact spot|village|village|near 201 204 203|ground river
    620 The Ferry Landing|4 exact spot|port|-|near 622 621|ground river
    621 The Fishing Weirs|4 exact spot|port|-|near 620 622|ground river
    622 The Records House|4 exact spot|manor|-|near 620 621|as hall
   201 Edda's Mill|4 exact spot|village|village|near 200 198 204|ground river
    623 The Mill|4 exact spot|farm|-|near 624
    624 The Millpond|4 exact spot|lake|-|near 623
   202 Krufuna|4 exact spot|village|village|near 199 204 203 198|ground town river|at 954 503 0
    625 The Counting House|4 exact spot|manor|-|near 626 627|as hall
    626 The Market Square|4 exact spot|market|-|near 625 627
    627 The Riverside Inn|4 exact spot|inn|-|near 626 625|ground river
   203 Ladrima|4 exact spot|village|village|near 199 200 204 202|ground hill woods
    628 The Border Watch|4 exact spot|tower|-|near 630 629
    629 The Smugglers' Trail|4 exact spot|road|-|near 628 630
    630 The Village Well|4 exact spot|place|-|near 628 629|as stone
   204 Tenrill River|4 exact spot|river|-|near 202 200 203 201 199|ground river
  25 Black Serpent Contamination Zone|3 location|place|-|near 50 31 54 11 231
  26 Castour Field|3 location|farm|land|near 23e 43e 47s 58se 34sw 30w 51
   205 Castour|4 exact spot|village|village|near 47 58|ground town|at 1432 565 0 deep
    631 The Old Soldier Tavern|4 exact spot|inn|-|near 632 633
    632 The Roadside Memorial|4 exact spot|place|-|near 631 633
    633 The Smithy|4 exact spot|shop|-|near 632 631
  27 Costuul|3 location|city|village|near 45 39 42e 60w 35se 243s|ground town2
   206 City Hall|4 exact spot|manor|house|near 208 207|floor 1
    634 The Mayor's Office|4 exact spot|slum|-|near 635|as office|floor 5|ground wall
    635 The Public Hall|4 exact spot|city|-|near 634|as quest|floor 0
   208 The Reservoir|4 exact spot|lake|-|near 206 207|as pool
   207 The Factories|4 exact spot|shop|-|near 206 208 184|as forge
   184 Dwarven Craftsman Guilds|4 exact spot|shop|-|near 233 229 207|as forge|also 182 183
  28 Elior Forest|3 location|forest|land|near 32n 33n 56w 61sw 38w 46 53 39|ground snow
   214 Black Lake|4 exact spot|lake|-|near 215 217 220|ground snow|at 1351 298 0 deep|also 209 210 211 212 213
   212 Blundering Snow Road|4 exact spot|road|-|near 215 217 220|ground snow|also 209 210 211 213 214
   215 The Frozen Elf Village|4 exact spot|village|village|near 219 216 209|ground snow woods|at 1362 275 0 deep
    636 The Communal Hall|4 exact spot|manor|-|near 637 638|as hall|ground snow
    637 Emilia's Home|4 exact spot|village|-|near 636 638|ground snow
    638 The Village Paths|4 exact spot|road|-|near 637 636|as path|ground snow
   211 Frozen Stiff Thicket|4 exact spot|forest|-|near 215 217 220|ground snow|at 1334 224 0 deep|also 209 210 212 213 214
   209 Gnarled Thicket|4 exact spot|forest|-|near 215 217 220|ground snow|at 1311 276 0 deep|also 210 211 212 213 214
   216 The Seal Clearing|4 exact spot|forest|-|near 215 217|ground snow|at 1356 251 0 deep
   217 Snow Blight's Domain|4 exact spot|manor|-|near 213 209 216|ground snow|at 1329 249 0 deep
   213 Thorny Woods|4 exact spot|forest|-|near 215 217 220|ground snow|at 1304 252 0 deep|also 209 210 211 212 214
   218 The Trading Village|3 location|village|village|near 220 32|ground woods|at 1356 201 0 deep
    639 The Forest Road|4 exact spot|road|-|near 640|ground snow
    640 The Trading Centre|4 exact spot|market|-|near 639|as market
   219 The Tree of Prayers|4 exact spot|village|-|near 215|ground snow|at 1337 272 0 deep
   210 Twisted Forest|4 exact spot|forest|-|near 215 217 220|ground snow|at 1326 295 0 deep|also 209 211 212 213 214
   220 The Western Village|4 exact spot|village|village|near 218 210|ground woods wall|at 1309 224 0 deep
    641 The Trading Post|4 exact spot|shop|-|near 642|as store
    642 The Watch Fence|4 exact spot|tower|-|near 641|ground snow
  29 Everlasting Darkness|4 exact spot|cave|-|near 48 9 113 47 58|floor -1
  30 Flanders|3 location|city|town|near 22 36s 37n 41w 26e 34se 242 193|ground hill
   1074 Doltero Amule's Mansion|4|manor|-|listed|id world of od lagna > lugunica > flanders > stub doltero amules mansion
   1075 Red-Light District (Hanamachi)|4|prison|-|listed|id world of od lagna > lugunica > flanders > stub red light district
   1076 Gambling Quarter (Kakemachi)|4|place|-|listed|id world of od lagna > lugunica > flanders > stub gambling quarter
   1077 Forest of the Elves|4|forest|-|listed|id world of od lagna > lugunica > flanders > stub forest of the elves
   221 The Abandoned Mansion|4 exact spot|manor|house|near 228
    643 The Creaking Stair|4 exact spot|place|-|near 644 645|as stair|floor 0
    644 The Locked Room|4 exact spot|place|-|near 643 645|as bed|floor 1
    645 The Wild Garden|4 exact spot|slum|-|near 643 644|as garden|floor 0
   222 The Balance|4 exact spot|inn|village|near 227 224 228|floor -1|ground town
    646 The Grand Casino|4 exact spot|manor|-|near 228|as mansion|floor 0
   223 The Black Market|4 exact spot|market|-|near 226 227 229
   224 Black Silver Coin Headquarters|4 exact spot|manor|house|near 229 225 222 226
    647 The Counting Vaults|4 exact spot|manor|-|near 649 648|as vault|floor -1
    648 The Pig King's Chamber|4 exact spot|place|-|near 649 647|as study|floor 1
    649 The Reception Hall|4 exact spot|place|-|near 648 647|as quest|floor 0|ground wall
   225 Council of Shadows Summit|4 exact spot|place|-|near 224
   183 Dwarven Craftsman Guilds|4 exact spot|shop|-|near 233 229 207|also 182 184
   226 The Earth Dragon Stockyards|4 exact spot|place|-|near 229 224 223|ground canals
   227 The Flower Prison Garden|4 exact spot|inn|village|near 222 223|floor -1|ground town wall
    650 The Whispering Orchid Pavilion|4 exact spot|manor|-|as mansion|ground wall
   228 The Golden Beetle's Office|4 exact spot|place|-|near 229 221 222 646
   229 The Trade District|4 exact spot|shop|-|near 226 228 223 183 224
  31 Foutour Plains|3 location|manor|land|near 54ne 50n 41e 19se 24sw 25
   230 The Argyle Estate|3 location|manor|house|near 231e
    651 The Cellar Laboratory|4 exact spot|place|-|near 652 653|as work|floor -1
    652 The Faded Hall|4 exact spot|place|-|near 651 653|as living|floor 0|ground wall
    653 The Last Field|4 exact spot|farm|-|near 652 651|as garden|floor 0
   231 Karsten Domain Estate|3 location|manor|house|near 230w 54ne 25n 41
    654 The Command Hall|4 exact spot|manor|-|as study|floor 0
  32 Ganacks|3 location|mine|town|near 33 28s 57 133nw 218 46|ground snow hill
   234 The Grand Chasm|4 exact spot|mine|-|near 235 233 232|as pit
   232 The Crystal Promenade|4 exact spot|road|-|near 234 235 233|as garden
   235 The Soot-Stained District|4 exact spot|place|-|near 234 232 233
   233 Dwarven Quarter|4 exact spot|mine|village|near 232 234 235 182|ground town snow
    1085 The Grand Mining Guild Hall|5|manor|-|as mansion|listed|id world of od lagna > lugunica > ganacks > dwarven quarter > stub grand mining guild hall
    1086 The Great Forge District|5|shop|-|as forge|listed|id world of od lagna > lugunica > ganacks > dwarven quarter > stub great forge district
    1087 The Hall of Blessings|5|temple|-|as church|listed|id world of od lagna > lugunica > ganacks > dwarven quarter > stub hall of blessings
  33 Gina Mountains|3 region|mountain|-|near 32 28 57 135|ground snow sand
  34 Guineb|3 location|mine|village|near 47e 26n 36w 20s 30nw 59|ground town hill
   236 The Assay House|4 exact spot|manor|-|near 237 238|as hall|ground wall
   237 The Dead Mine|4 exact spot|cave|-|near 236 238
   238 The Miners' Row|4 exact spot|city|-|near 237 236|floor -1
  35 Hanumas|3 location|village|village|near 39 37s 42w 53n 27w 21 45|ground woods
   239 The Domain Gate|4 exact spot|road|-|near 241 240
   240 The Village Green|4 exact spot|forest|-|near 239 241|as garden
   241 The Waystation Inn|4 exact spot|inn|-|near 239 240|floor 1
  36 Hyclara Plateau|3 location|mountain|wild|near 30n 22se 34e 19w 48sw 20s|ground hill
   242 Forest of the Elves|3 location|forest|-|near 30e|as grove|ground hill snow
  37 Lifaus Plains|3 location|road|land|near 54w 39n 35n 61ne 41sw 30s 71 51|ground sand
   243 Bonobo|3 location|village|village|near 247n 244s 27 248|ground town
    655 The Barrel Yard|4 exact spot|camp|-|near 656 657
    656 The Distilleries|4 exact spot|shop|-|near 655 657
    657 The Tasting House|4 exact spot|inn|-|near 656 655
   244 Cramlin|3 location|village|village|near 248 243n 54 667 249|ground town hill
    658 The Cracked Square|4 exact spot|market|-|near 659 660
    659 The Miners' Inn|4 exact spot|inn|-|near 658 660|ground wall
    660 The Mountain Road|4 exact spot|road|-|near 658 659
   245 Fleur|3 location|village|village|near 247w 246|ground town
    661 The Earth Dragon Stables|4 exact spot|camp|-|near 663 662
    662 The Fauzen House|4 exact spot|village|-|near 663 661|as home|ground wall
    663 The Highway Inn|4 exact spot|inn|-|near 661 662
   246 Flugel's Tree|4 exact spot|forest|-|near 248 245 247 0
   247 Millgray|3 location|village|village|near 245e 243s 246 249|ground town2 hill
    664 The Grain Exchange|4 exact spot|market|-|near 666 665
    665 The Ore Mills|4 exact spot|farm|-|near 666 664|as mill
    666 The Windmill Ridge|4 exact spot|farm|-|near 664 665
   248 Mount Cordor|4 exact spot|mountain|land|near 244 246 243
    667 Nest of the Earth Snake|4 exact spot|cave|-|near 244|ground wall|at 1125 410 0 deep
   249 Pandora's Cave|4 exact spot|cave|under|near 247 244 54w|ground hill|at 1105 381 0 deep
    668 The Hidden Mouth|4 exact spot|cave|-|near 669 670
    669 The Torchlit Hall|4 exact spot|manor|-|near 668 670
    670 The White Hollow|4 exact spot|lake|-|near 669 668|as water
  38 Lost Forest of Kremaldy|3 region|forest|-|near 56 53 21 39 28
  39 Mathers Domain|3 region|manor|-|near 35 27 53 45 21 56 38 28 42 148 145 37 55 40 62
  40 The Mathers Workshop|3 location|shop|house|near 39|at 1182 352 0
   250 The Doll Room|4 exact spot|shop|-|near 252 251|as doll|floor 0|ground wall snow
   251 The Hidden Path|4 exact spot|forest|-|near 252 250|as blank|floor 0
   252 The Workroom|4 exact spot|place|-|near 250 251|as work|floor 0
  41 McMahon Manor|4 exact spot|manor|house|near 231 54 30 31 37 19
   253 The Cells Below|4 exact spot|manor|-|near 255 254|as cell|floor -1
   254 Miklotov's Study|4 exact spot|place|-|near 255 253|as study|floor 1
   255 The Reception Hall|4 exact spot|forest|-|near 254 253|as quest|floor 0
  42 Miload Mansion|3 location|manor|house|near 45 27 53 21 35 39
   256 Annerose's Study|4 exact spot|manor|-|near 257 258|as study|floor 1
   257 The Entrance Hall|4 exact spot|place|-|near 256 258 260 259|as hall|floor 0
   258 The Guest Wing|4 exact spot|camp|-|near 257 256 260 259|as guest|floor 1
   259 Meili's Room|4 exact spot|cave|-|near 258 257|as bed|floor 1|ground wall
   260 The Memorial Garden|4 exact spot|place|-|near 257 258|as garden|floor 0
  43 Mirula|3 location|village|village|near 23 26w|ground sand wall
   261 The Dune Outfitter|4 exact spot|shop|-|near 262 263|as store|ground sand
   262 The Inn|4 exact spot|inn|-|near 261 263|ground wall sand
   263 The Stable|4 exact spot|camp|-|near 261 262|ground sand
  44 The Misere Estate|3 location|manor|estate|near 60 53 49 50 138|ground hill river
   264 The Granaries|4 exact spot|farm|-|near 265 266|ground river
   265 The Great Hall|4 exact spot|manor|-|near 264 266
   266 The Militia Yard|4 exact spot|camp|-|near 265 264
  45 New Roswaal Manor|3 location|manor|house|near 27 42 35 53 39|floor -1|later
   267 The Baths|4 exact spot|place|-|near 277 275|later
   268 The Dining Room|4 exact spot|place|-|near 276 273 278 281|ground wall|later
   269 The Dungeon|4 exact spot|cave|-|near 271|later
   270 The East Wing Archive|4 exact spot|shop|-|near 271 280
   271 The East Wing Basement|4 exact spot|manor|-|near 270 269
   272 Emilia's Room|4 exact spot|forest|-|near 281 274 280
   273 The Entrance Hall|4 exact spot|manor|-|near 278 268 274 275|ground wall|later
   274 The Garden|4 exact spot|farm|-|near 273 272|later
   275 The Guest Rooms|4 exact spot|place|-|near 277 267 273|later
   276 The Kitchen|4 exact spot|market|-|near 268 277|later
   277 The Maids' Rooms|4 exact spot|manor|-|near 275 279 276 267|later
   278 The Reception Parlor|4 exact spot|place|-|near 273 268 280|later
   279 Rem's Sickroom|4 exact spot|place|-|near 277 281
   280 Roswaal's Study|4 exact spot|tower|-|near 278 270 272
   281 {{user}} & Beatrice's Room|4 exact spot|manor|-|near 272 279 268
  46 Oni Clan Village|3 location|village|village|near 28 32|ground ruins woods|at 1387 276 0
   282 The Burned Longhouses|4 exact spot|ruin|-|near 284 283
   283 The Forest Path|4 exact spot|road|-|near 282 284
   284 The Twins' Home|4 exact spot|ruin|-|near 282 283|as ruin|ground wall snow
  47 Pappelt|3 location|village|village|near 58e 34w 29s 20sw 26 205|ground town woods
   285 The Market Lane|4 exact spot|market|-|near 286 287
   286 Regin Suwen's Home|4 exact spot|village|-|near 287 285
   287 The Webbed Woods|4 exact spot|forest|-|near 286 285
  48 Picoutatte|3 location|city|town|near 58 29 36 87 19|with 58
   1078 Suwen Company HQ|4|place|-|as mansion|listed|id world of od lagna > lugunica > picoutatte > stub suwen company hq
   1079 The Gold Wolf's Cup|4|inn|-|listed|id world of od lagna > lugunica > picoutatte > stub gold wolfs cup
   1080 Regundra Mansion|4|manor|-|listed|id world of od lagna > lugunica > picoutatte > stub regundra mansion
   288 The Central District|4 exact spot|tower|-|also 289 290 291 292
   290 The Eastern District|4 exact spot|place|-|also 288 289 291 292
   292 The Northern District|4 exact spot|manor|-|also 288 289 290 291
   291 The Southern District|4 exact spot|place|-|also 288 289 290 292
   289 The Western District|4 exact spot|city|-|also 288 290 291 292
  49 Priestella|3 location|port|town|near 50e 44ne 52 75 178|aka Water Gate City Priestella; Watergate City|floor -1|ground canals wall
   296 Control Towers|4 exact spot|city|-|near 299 304 302 297
    674 The First District Tower|4 exact spot|tower|-|near 676 677 675 678
    676 The Second District Tower|4 exact spot|tower|-|near 674 677 675 678
    677 The Third District Tower|4 exact spot|tower|-|near 674 676 675 678 301|ground canals
    675 The Fourth District Tower|4 exact spot|tower|-|near 674 676 677 678 304|ground canals
    678 The Under-Canal Tunnels|4 exact spot|temple|-|near 674 676 677 675 682|ground canals
   300 Muse Company HQ|4 exact spot|manor|house|near 294 305 293
    684 Kiritaka's Office|4 exact spot|shop|-|near 686 685|as office|floor 2
    685 The Meeting Hall|4 exact spot|city|-|near 684 686|as quest|floor 0|ground canals wall
    686 The Metia Vaults|4 exact spot|place|-|near 684 685|as vault|floor -1
   294 City Hall|4 exact spot|manor|house|near 298 300 303 293
    671 The Broadcast Room|4 exact spot|tower|-|near 672 673|as work|floor 3
    672 The Council Chamber|4 exact spot|tower|-|near 671 673|as office|floor 2
    673 The Great Stair|4 exact spot|tower|-|near 672 671|as hall|floor 0|ground canals
   293 Central Plaza|4 exact spot|market|-|near 294 298 303 295 300 305 301 297|ground canals
   305 Water Plumage Inn|4 exact spot|inn|-|near 300 302 293 301
   299 Great Temple|4 exact spot|temple|under|near 296 304|floor -1
    679 The Drowned Hall|4 exact spot|lake|-|near 682 681 680 683|as water|ground wall
    680 The Founder's Wall|4 exact spot|shop|-|near 682 681 679 683|as stores
    681 The Guardian's Hall|4 exact spot|castle|-|near 682 679 680 683|as seat
    682 The Hidden Trapdoor|4 exact spot|cave|-|near 681 679 680 683 678|as mouth|ground canals
    683 Typhon's Remains|4 exact spot|ruin|-|near 682 681 679 680|as tomb
   304 The Water Cage Prison|4 exact spot|prison|under|near 299 296 675
    1088 The Deep Ward (Row S)|5|prison|under|as cells|listed|id world of od lagna > lugunica > priestella > water cage prison > stub deep ward
     1089 Cell S-1|6|prison|-|as cells|listed|id world of od lagna > lugunica > priestella > water cage prison > stub deep ward > stub cell s 1
     1090 Cell S-2|6|prison|-|as cells|listed|id world of od lagna > lugunica > priestella > water cage prison > stub deep ward > stub cell s 2
    1091 Cell 404 (The Nameless Cell)|5|prison|-|as cells|listed|id world of od lagna > lugunica > priestella > water cage prison > stub cell 404
    1092 The Inquisitor's Room|5|manor|-|as hall|listed|id world of od lagna > lugunica > priestella > water cage prison > stub inquisitors room
    690 The Archbishops' Cells|4 exact spot|prison|-|near 691 692|as cells
    691 The Descent Shaft|4 exact spot|cave|-|near 690 692|as mouth|ground canals wall
    692 The Interrogation Room|4 exact spot|cave|-|near 691 690|as pit|ground canals wall
   295 City Park|4 exact spot|city|-|near 293 301
   303 Time Tower|4 exact spot|tower|house|near 294 293 297|ground canals
    687 The Crystal Clock|4 exact spot|tower|-|near 689 688|as work|floor 2|ground canals
    688 The Spire Ledge|4 exact spot|tower|-|near 689 687|as blank|floor 3
    689 The Tower Foot|4 exact spot|tower|-|near 687 688|as hall|floor 0
   302 Tigracy Bridge|4 exact spot|road|-|near 305 296 50 75|ground river
   297 The Derelict Theater|4 exact spot|road|-|near 303 296 293|ground canals
   298 Execution Grounds|4 exact spot|city|-|near 294 293|ground canals
   301 The Third District Church|4 exact spot|temple|-|near 293 295 305 677|ground canals
  50 Redonas Plateau|3 location|mountain|-|near 49w 44n 54e 31s 302 25|ground hill
  51 The Reeback Estate|3 location|manor|house|near 37w 26s 61n|at 1341 394 0
   306 The Collapsed Halls|4 exact spot|place|-|near 307 308|as blank|floor 0
   307 The Gallery of Curios|4 exact spot|place|-|near 306 308|as archive|floor 1
   308 The Vault|4 exact spot|place|-|near 307 306|as vault|floor -1
  52 Rimpleton|3 location|port|village|near 24e 75 49 178|ground town2 river|at 837 519 0
   309 The Customs House|4 exact spot|shop|-|near 311 310|ground river
   310 The Ferry Stairs|4 exact spot|port|-|near 311 309|as pier
   311 The River Docks|4 exact spot|port|-|near 309 310|ground sea-1 river
  53 Roswaal's Mansion|3 location|manor|house|near 21 28 56 42 45 35 44 60 39 38 62|aka Roswaal Manor; Roswaal's Manor; Roswaal Mansion; Old Roswaal Manor; Mathers Manor; Mathers Mansion
   315 The Guest Room|4 exact spot|manor|-|near 312 313 314 316 317 318|floor 1
   316 The Kitchen & Dining Hall|4 exact spot|manor|-|near 312 313 314 315 317 318
   317 The Maids' Quarters|4 exact spot|manor|-|near 312 313 314 315 316 318
   312 Emilia's Room|4 exact spot|manor|-|near 313 314 315 316 317 318|ground snow
   318 Roswaal's Study|4 exact spot|manor|-|near 312 313 314 315 316 317|ground wall
   313 Forbidden Library|4 exact spot|manor|-|near 312 314 315 316 317 318 0|aka The Library; Beatrice's Library|ground wall
   314 The Gardens|4 exact spot|manor|-|near 315 316 312 313 317 318
  54 Royal Capital|3 location|capital|town|near 37e 31sw 50w 41se 244 25 63 231 249|aka Royal Capital of Lugunica; Capital of Lugunica; Lugunica's Capital|floor -1|ground canals
   319 Back Alley|4 exact spot|slum|-|near 324 334 320 750
   320 Commercial District|4 district|city|village|near 324 321 325 334 319|ground town2
    693 Kadomon's Fruit Stall|4 exact spot|market|-|near 695 324 694
    694 Russell Fellow's Mansion|4 exact spot|manor|house|near 695 693
     974 The Dining Hall|4 exact spot|camp|-|near 976 975|as dining|floor 0
     975 The Quiet Room|4 exact spot|castle|-|near 976 974|as parlor|floor 0|later
     976 Russell's Office|4 exact spot|place|-|near 974 975|as office|floor 1
    695 Trading Street|4 exact spot|city|-|near 693 694 324
   321 Commoner District|4 district|city|village|near 320 334 325 324|ground town2
    696 Cascus Tavern|4 exact spot|inn|-|near 700 699
    697 The Commoners' Church|4 exact spot|temple|-|near 698
    698 Dragon Times Headquarters|4 exact spot|manor|-|near 697 700|as hall
    699 Roswaal's Tavern|4 exact spot|inn|-|near 700 696|as inn
    700 Silver Shield Tavern|4 exact spot|inn|-|near 696 699 698
   182 Dwarven Craftsman Guilds|4 exact spot|shop|-|near 233 229 207|also 183 184
   322 Grand Cathedral|3 location|temple|house|near 325 327 328
    701 The Heroes' Plaza|4 exact spot|market|-|near 702 703|as hall|floor 0
    702 The Nave|4 exact spot|temple|-|near 701 703|as altar|floor 0
    703 The Sacristy|4 exact spot|castle|-|near 702 701|as store|floor 0|ground wall
   323 The Knights' Garrison|3 location|castle|house|near 329 327 332
    704 The Armory & Dragon Stables|4 exact spot|castle|-|near 711 705 707|as store|floor 0
    705 The Commander's War Room|4 exact spot|castle|-|near 704 706 707 708 709 710 711|as office|floor 1
    706 The Dining Hall|4 exact spot|forest|-|near 711 709 705 710|as dining|floor 0
    707 The Forge|4 exact spot|shop|-|near 704 705|as work|floor 0
    708 The Garrison Dungeons|4 exact spot|castle|-|near 326 705|as cell|floor -1|ground wall
    709 The Knights' Barracks|4 exact spot|capital|-|near 706 705 710|as beds|floor 1
    710 The Officer Suites & Lounges|4 exact spot|castle|-|near 706 709 705|as parlor|floor 1
    711 The Training Coliseum|4 exact spot|arena|-|near 706 704 705|as train|floor 0|ground wall
   324 Market Square|4 exact spot|market|-|near 319 321 333 320 695 693
   325 Noble District|3 location|manor|town|near 327 322 333 320 321 331|ground wall
    712 Auxiliary Astrea Manor|4 exact spot|manor|house|near 714 717 721 720|ground wall
     977 The Entrance Hall|4 exact spot|place|-|near 978 979|as hall|floor 0
     978 Felt's Rooms|4 exact spot|place|-|near 977 979|as bed|floor 1
     979 The Walled Garden|4 exact spot|castle|-|near 977 978|as garden|floor 0|ground wall
    713 Auxiliary Barielle Manor|4 exact spot|manor|house|near 714 721
     980 Priscilla's Suite|4 exact spot|city|-|near 982 981|as bed|floor 1
     981 The Ruined Wing|4 exact spot|ruin|-|near 982 980|as store|floor 0|ground wall|later
     982 The Scarlet Salon|4 exact spot|place|-|near 980 981|as parlor|floor 0
    714 Auxiliary Karsten Manor|4 exact spot|manor|house|near 712 717 718 715 713|aka Karsten Mansion; Crusch's Mansion; Crusch's Manor; Karsten Residence
     983 Crusch's Study|4 exact spot|place|-|near 984 985|as study|floor 1
     984 The Guest Room|4 exact spot|place|-|near 983 985|as guest|floor 1
     985 The Training Yard|4 exact spot|place|-|near 984 983|as train|floor 0
    715 Cat-Human Servant Quarters|4 exact spot|place|-|near 721 714 717
    716 Guard Station|4 exact spot|place|-|near 718 719 720
    717 Juukulius Manor|4 exact spot|manor|house|near 714 712 721 715
     986 The Camp Office|4 exact spot|camp|-|near 987 988|as office|floor 0
     987 The Hall of Knights|4 exact spot|place|-|near 986 988|as quest|floor 0
     988 Julius's Room|4 exact spot|place|-|near 987 986|as bed|floor 1
    718 Miklotov's Manor|4 exact spot|manor|house|near 716 714
     989 The Book Room|4 exact spot|castle|-|near 990|as archive|floor 0
     990 The Receiving Room|4 exact spot|place|-|near 989|as parlor|floor 0|later
    719 Nico Olsen's Mansion|4 exact spot|manor|house|near 721 716 720
     991 The Baron's Office|4 exact spot|place|-|near 992|as office|floor 0
     992 The Front Parlour|4 exact spot|place|-|near 991|as parlor|floor 0
    720 Regulus's Mansion|4 exact spot|manor|house|near 721 719 712 716|ground wall
     993 The Banquet Hall|4 exact spot|place|-|near 995 994|as dining|floor 0
     994 The Brides' Wing|4 exact spot|place|-|near 993 995|as beds|floor 1
     995 The Grand Hall|4 exact spot|manor|-|near 993 994|as quest|floor 0
    721 Rendezvous Street|4 exact spot|road|-|near 712 717 719 715 713 720
   326 The Prison Tower|4 exact spot|tower|house|near 327 330 708|floor 1
    722 The Gatehouse|4 exact spot|tower|-|near 724 723|as hall|floor 0
    723 The Sealed Cell|4 exact spot|tower|-|near 724 722|as cell|floor 2
    724 The Upper Cells|4 exact spot|place|-|near 722 723|as cell|floor 1
   327 Royal Castle|3 location|castle|house|near 326 325 331 330 322 323|floor -1
    725 Assembly Hall|4 exact spot|castle|-|near 731 726 730|as quest|floor 0
    726 Bordeaux Zergev's Office|4 exact spot|castle|-|near 725 731|as office|floor 1
    727 Castle Chapel|4 exact spot|castle|-|near 728 729 730|as altar|floor 0
    728 Ceremony Hall|4 exact spot|place|-|near 731 727|as hall|floor 0
    729 Courtyard Garden|4 exact spot|place|-|near 727 731|as train|floor 0
    730 Dragon Stone Chamber|4 exact spot|castle|-|near 725 727 731|as vault|floor -1
    731 Throne Room|4 exact spot|place|-|near 725 728 729 726 730|as throne|floor 1
   328 Royal Cemetery|4 exact spot|place|-|near 322|ground wall
   329 The Royal Knights' Academy|3 location|school|house|near 323 332
    732 The Academy Dragon Paddocks|4 exact spot|school|-|near 736 733|as train|floor 0
    733 The Cadet Dormitories|4 exact spot|place|-|near 732 734 735 736 737|as beds|floor 1
    734 The Lecture Halls|4 exact spot|school|-|near 737 736 733 735|as study|floor 0
    735 The Magicreation Labs|4 exact spot|school|-|near 734 733|as work|floor 1|ground wall
    736 The Sparring Yards|4 exact spot|desert|-|near 734 732 733|as train|floor 0
    737 The Strategy Hall|4 exact spot|place|-|near 734 733|as quest|floor 0|ground wall
   330 Royal Magic Research Institute|4 exact spot|school|house|near 327 326 332
    738 The Lecture Hall|4 exact spot|tower|-|near 740 739|as quest|floor 0|ground wall
    739 The Old Cell Level|4 exact spot|prison|-|near 738 740|as cell|floor -1
    740 The Research Floors|4 exact spot|tower|-|near 738 739|as work|floor 1
   331 Royal Residence|4 exact spot|manor|house|near 327 325
    741 The Banquet Hall|4 exact spot|place|-|near 742|as dining|floor 0
    742 The Guest Suites|4 exact spot|place|-|near 741|as guest|floor 1
   332 The Royal Treatment Center|3 location|heal|house|near 323 329 330
    743 The Apothecary & Herb Gardens|4 exact spot|place|-|near 745|as store|floor 0|ground wall
    744 The Healing-Mage Training Hall|4 exact spot|place|-|near 746|as train|floor 0
    745 The Recovery Wards|4 exact spot|place|-|near 747 743|as sick|floor 1
    746 The Research Laboratories|4 exact spot|place|-|near 747 744|as work|floor 1
    747 The Surgical Theater|4 exact spot|place|-|near 745 746|as sick|floor 0
   333 The Sewers|4 exact spot|cave|under|near 325 324 334
    748 Hidden Cathedral|4 exact spot|temple|under|near 749|as altar
     996 The Fingers' Quarters|4 exact spot|village|-|near 997 998|as homes
     997 The Gathering Hall|4 exact spot|temple|-|near 996 998|as altar|ground wall
     998 The Gospel Vault|4 exact spot|shop|-|near 997 996|as stores
    749 The Iron Gutter|4 exact spot|lake|-|near 748|as water|ground wall
   334 The Slums|4 exact spot|slum|village|near 319 321 333 320|ground town poor
    750 Old Man Rom's Loot House|4 exact spot|shop|-|near 319|as store
  55 San Fantrus|3 location|village|village|near 39|ground town|at 1160 336 0
   335 The Market Street|4 exact spot|market|-|near 336|ground hill
   336 The Mathers Villa|4 exact spot|manor|house|near 335
    751 The Great Room|4 exact spot|manor|-|near 752|as living|floor 0
    752 The Locked Study|4 exact spot|place|-|near 751|as study|floor 1
  56 The Sanctuary|3 location|temple|village|near 38 53sw 21sw 28e 61s 39|aka Sanctuary of Kremaldy|ground woods
   338 The Cathedral|4 exact spot|temple|-|near 342 341 339 337 340
   341 The Residency Area|4 exact spot|city|-|near 342 338 340 337 339|as row
   339 Echidna's Tomb|4 exact spot|ruin|under|near 337 338 340 341 342 0|aka The Tomb; Witch's Tomb; Tomb of Echidna|as ruin
    753 The Depths|4 exact spot|ruin|-|near 755 754|as tomb
    754 The Entrance Corridor|4 exact spot|cave|-|near 755 753|ground wall
    755 The Trial Chamber|4 exact spot|temple|-|near 754 753
   337 The Barrier Boundary|4 exact spot|place|-|near 338 339 340 341 342|as stone
   340 The Laboratory|4 exact spot|cave|-|near 337 338 339 341 342
   342 The Village Center|4 exact spot|market|-|near 337 338 339 340 341|as market
  57 Scattered Islands|3 region|place|-|near 33 32 23e|ground sea135
  58 Shamrock Valley|3 location|place|-|near 47w 29s 26n 48 59 116 205 433
  59 Sphinx's Testing Grounds|4 exact spot|place|wild|near 20 58e 34n|ground woods|at 1350 584 0
   343 The Corpse Pens|4 exact spot|camp|-|near 344 345|ground wall
   344 The Fog Wall|4 exact spot|mountain|-|near 345 343|as crag
   345 The Sealed Chambers|4 exact spot|ruin|-|near 344 343|as ruin
  60 The Trias Estate|3 location|manor|estate|near 53ne 44 27 138 144
   346 The Family Graves|4 exact spot|ruin|-|near 347 348|ground wall
   347 The Manor Hall|4 exact spot|manor|-|near 346 348
   348 The South Fields|4 exact spot|farm|-|near 347 346
  61 Warwar|3 location|village|village|near 28e 56n 21w 37s 51|ground town woods
   349 The Deserter's Mansion|4 exact spot|manor|house|near 351 350
    756 The Gilded Hall|4 exact spot|manor|-|near 757|as quest|floor 0|ground wall
    757 The Strongroom|4 exact spot|manor|-|near 756|as vault|floor -1
   350 The Forest Road|4 exact spot|road|-|near 351 349|ground snow
   351 The Town Square|4 exact spot|market|-|near 349 350
  62 Witch Cult Forward Camp|3 location|camp|camp|near 21 53 39 191|ground woods hill
   352 The Cave Sanctum|4 exact spot|cave|-|near 353 354|ground hill
   353 The Fingers' Tents|4 exact spot|camp|-|near 352 354
   354 The Lookout Rocks|4 exact spot|tower|-|near 352 353|ground hill
  63 The Concord Roads|3 travel infrastructure|school|-|near 142 130 178 54 136 457 138|ground river snow|also 64 65 66
  67 The Drug Dens|4 exact spot|slum|-|ground wall|also 68 69 70
  71 Giant Historical Sites|3 location|place|-|near 37 106 164|also 72 73 74
  75 Great Tigracy River|3 location|river|-|near 137 130 49 52 178 98 302|ground sea-1 river snow|also 76 77 78
  79 Succubus Safe House Network|4 exact spot|cave|-|floor -1|also 80 81 82
 10 Gusteko|2 nation|nation|land|near 8se 12sw 174|aka Holy Kingdom of Gusteko|ground river snow
  66 The Concord Roads|3 travel infrastructure|school|-|near 142 130 178 54 136 457 138|ground river snow|also 63 64 65
  70 The Drug Dens|4 exact spot|slum|-|ground wall|also 67 68 69
  74 Giant Historical Sites|3 location|place|-|near 37 106 164|also 71 72 73
  78 Great Tigracy River|3 location|river|-|near 137 130 49 52 178 98 302|ground sea-1 river snow|also 75 76 77
  82 Succubus Safe House Network|4 exact spot|cave|-|floor -1|also 79 80 81
  126 Mount Kanai|3 location|mountain|-|near 133 132 130 131 141 140 142 147 153 154|ground river snow|also 127 128 129
  127 The Albis River|3 location|river|-|near 133 132 130 131 141 140 142 147 153 154|ground river snow|also 126 128 129
  128 Virga Mountains|3 location|mountain|-|near 133 132 130 131 141 140 142 147 153 154|ground river snow|also 126 127 129
  129 Tekran Ravine|3 location|mountain|-|near 133 132 130 131 141 140 142 147 153 154|ground river snow|also 126 127 128
  130 Albis|3 location|city|village|near 137 127w 151n 78 140 66 138|ground town2 snow river
   444 The Glacier Edge|4 exact spot|mountain|-|near 445 446|as crag|ground river
   445 The River Quays|4 exact spot|port|-|near 446 444|ground river
   446 The Thaw Market|4 exact spot|market|-|near 445 444|ground river
  131 Brownlands|3 region|mountain|-|near 152 143w 128 174sw 132|ground snow
  132 Drisstay|3 location|city|village|near 129 142e 131w 141 151|ground town2 snow hill
   447 The Avalanche Shelters|4 exact spot|cave|-|near 448 449 495|as pit|ground hill wall snow
   495 The Breaking Yards|4 exact spot|castle|-|near 448 447 449|ground wall snow
   448 The Ravine Gate|4 exact spot|road|-|near 449 447 495
   449 The Traders' Steps|4 exact spot|market|village|near 448 447 495|as market|ground town snow hill
    879 Old Pike's Room|4 exact spot|inn|-|as inn
  133 Eternia|3 location|city|village|near 126 154 136w 148sw 32se|ground town2 snow
   450 The Contract Hall|4 exact spot|manor|-|near 452 451|as hall
   451 The Kanai Path|4 exact spot|road|-|near 452 450 154
   452 The Spirit Shrines|4 exact spot|temple|-|near 450 451 453
   453 The Under-Streets|4 exact spot|city|under|near 452|as pit|ground snow
    882 The Frozen Fountains|4 exact spot|lake|-|near 881 883|as water|ground snow
    883 The Shrine-Cellar Ways|4 exact spot|road|-|near 881 882|as way|ground hill wall
    881 The White Arcades|4 exact spot|village|-|near 882 883|ground snow
  134 Featherrun Mansion|3 location|manor|house|near 148 144|ground snow|at 1136 230 2
   454 The Caretaker's Rooms|4 exact spot|manor|-|near 456 455|as bed|floor 1
   455 The Ritual Room|4 exact spot|place|-|near 456 454|as altar|floor 0|ground wall
   456 The Sisters' Hall|4 exact spot|place|-|near 455 454|as living|floor 0
  135 Frostchain Staging Posts|4 exact spot|mountain|-|near 138 144 148 33
  136 Glacia|3 location|capital|town|near 149n 151w 142w 144s 133e 66 148|ground wall snow hill|with 871
   458 Cathedral of Odglass|4 exact spot|temple|house|near 457 459 460 461 462 463 149|as cathedral|ground snow|way central
    857 The Altar of Odglass|4 exact spot|temple|-|near 859 860 862|as altar|floor 0
    858 The Facade of Heroes|4 exact spot|temple|-|near 859 860|as hall|floor 0|ground snow
    859 The Hall of Purity|4 exact spot|lake|-|near 858 857 861|as quest|floor 0|ground wall snow
    861 The Purification Frescoes|4 exact spot|temple|-|near 859|as archive|floor 1|ground snow
    860 The Sky Bridges|4 exact spot|temple|-|near 858 460 857|as hall|floor 2
    862 The Undercroft|4 exact spot|shop|-|near 857|as vault|floor -1
   457 Academy of Glacia|3 location|school|estate|near 460 66 149 458 459 461 462|as quad|ground snow wall|with 1004
    1082 The Grand Hall|4|manor|-|as wing|listed|id world of od lagna > gusteko > glacia > academy of glacia > stub grand hall
    1083 Training Yards|4|camp|-|listed|id world of od lagna > gusteko > glacia > academy of glacia > stub training yards
    839 The Academy Archives|4 exact spot|school|house|near 850 840 841|floor 1|ground snow
     1041 The Open Stacks|4 exact spot|place|-|near 1042|as archive|floor 0
     1042 The Restricted Reading Room|4 exact spot|place|-|near 1041|as study|floor 1
    840 Administrative Wing|4 exact spot|school|house|near 843 852 839 850 855 847 844|as mansion|floor 0|ground snow
     999 The Chapel|4 exact spot|school|-|near 1000 1002|as altar|floor 0
     1000 The Faculty Wing|4 exact spot|place|-|near 1001 999 1002|as office|floor 1
     1001 The Principal's Office|4 exact spot|tower|-|near 1000 1002|as study|floor 2
     1002 The Student Council Offices|4 exact spot|place|-|near 1001 1000 999|as office|floor 0
    841 The Artificer's Quarter|4 exact spot|shop|house|near 850 839 846 854|as forge|ground snow
     1027 The Breaker Cells|4 exact spot|place|-|near 1024 1025 1026|as cell|floor -1
     1025 The Lagmite Stores|4 exact spot|place|-|near 1024 1026 1027|as store|floor 0
     1026 The Metia Registration Office|4 exact spot|place|-|near 1024 1025 1027|as office|floor 0
     1024 The Workshop Halls|4 exact spot|shop|-|near 1025 1026 1027|as work|floor 0
    842 The Bathhouse & Laundries|4 exact spot|school|house|near 847 854|as bath|ground snow
     1039 The Common Baths|4 exact spot|place|-|near 1038 1040|as baths|floor 0
     1040 The Laundries|4 exact spot|city|-|near 1038 1039|as store|floor 0
     1038 The Noble Baths|4 exact spot|tower|-|near 1039 1040|as baths|floor 1
    843 The Bell Tower & Walls|4 exact spot|tower|wild|near 840 844 849 854|as tower|ground snow wall
     1021 The Bell Tower|4 exact spot|tower|-|near 1022 1023
     1022 The Pilgrim's Arch|4 exact spot|road|-|near 1021 1023|as gate
     1023 The Walls & the Watch|4 exact spot|tower|-|near 1021 1022|ground wall
    844 The Concord Grounds|4 exact spot|manor|estate|near 843 845 840 854|as mansion|ground snow
     1017 The Ceremonial Ground|4 exact spot|place|-|near 1016 1018 1019 1020|as stone|ground snow
     1020 The Guest Palaces|4 exact spot|manor|-|near 1016 1017 1018 1019|as mansion
     1016 The Summit Hall|4 exact spot|manor|-|near 1017 1018 1019 1020|as hall|ground wall
     1018 The Vollachian Delegation Quarters|4 exact spot|manor|-|near 1016 1017 1019 1020|as wing
     1019 The West Liaison Offices|4 exact spot|manor|-|near 1016 1017 1018 1020|as wing
    845 The Crucible|4 exact spot|arena|estate|near 852 853 846 856 844|as arena|ground snow
     1036 The Gates of Iron and Gold|4 exact spot|road|-|near 1037
     1037 The Under-Halls|4 exact spot|cave|-|near 1036|as pit
    846 The Departmental Arenas|4 exact spot|arena|wild|near 856 845 841|ground snow
     1014 The Anti-Resonance Chambers|4 exact spot|manor|-|near 1013 1015|as hall
     1015 The Balcony of Communion|4 exact spot|tower|-|near 1013 1014|as tower
     1013 The Sparring Coliseum|4 exact spot|arena|-|near 1014 1015|ground wall
    847 Dormitories|4 exact spot|school|estate|near 842 854 840|as mansion|ground snow
     1043 The In-Between|4 exact spot|manor|-|near 1044 1045|as hall
     1003 Room Interiors|4 exact spot|manor|-|as wing
     1045 The Spire of Gold|4 exact spot|tower|-|near 1043 1044|as tower
     1044 The Stone Ward|4 exact spot|city|-|near 1043 1045|as row
    848 The Ever-Frost Array|4 system overlay|tower|-|near 855 849|as tower
    849 The Frostwood|4 exact spot|forest|-|near 851 853 843 848|ground snow
    850 Grand Amphi-Theater|4 exact spot|arena|-|near 839 841 840|as arena|ground wall
    851 The Hallowed Grove|4 exact spot|forest|-|near 849 853|ground snow
    852 The Infirmary|4 exact spot|heal|house|near 845 840 856 853|as hall|ground snow
     1035 The Apothecary|4 exact spot|place|-|near 1032 1033 1034|as store|floor 0|ground wall
     1034 The Diagnostic Office|4 exact spot|camp|-|near 1032 1033 1035|as office|floor 0
     1032 The Open Ward|4 exact spot|place|-|near 1033 1034 1035|as sick|floor 0
     1033 The Quiet Rooms|4 exact spot|school|-|near 1032 1034 1035|as sick|floor 1
    853 The Menagerie|4 exact spot|camp|-|near 845 849 851 854 852|as yard
    854 The Provisioning Quarter|4 exact spot|farm|village|near 847 842 853 843 844 841|ground snow
     1028 The Glasshouse Gardens|4 exact spot|forest|-|near 1029 1030 1031|as garden|ground snow
     1029 The Granaries & Deep Cellars|4 exact spot|shop|-|near 1028 1030 1031|as store|ground snow
     1030 The Great Kitchens|4 exact spot|inn|-|near 1028 1029 1031|as inn
     1031 The Supply Yard|4 exact spot|camp|-|near 1028 1029 1030|as yard|ground snow
    855 Restricted Areas|4 exact spot|school|house|near 848 840 856|ground snow
     1004 The Eastern Wing|4 exact spot|school|-|near 1007 1006 1005|as study|floor 1|ground wall snow
     1005 Gaddogi's Prison Chamber|4 exact spot|prison|-|near 1004 1006 1007 1008|as cell|floor -1|ground snow
     1006 The Inversion Chamber|4 exact spot|place|-|near 1004 1007 1005|as work|floor -1
     1007 The Maintenance Tunnels|4 exact spot|school|-|near 1004 1005 1006 1008|as store|floor -1
     1008 The Repository of Names|4 exact spot|school|-|near 1007 1005|as archive|floor 0
    856 Training Grounds|4 exact spot|camp|-|near 846 845 855 852
   460 Grand Library of Glacia|3 location|school|house|near 457 458 459 461 462 463 860|as quad|ground snow
    867 The Outer Halls|4 exact spot|school|-|near 870 872 871|as quest|floor 0
    868 The Record of Oaths|4 exact spot|temple|-|near 870 872 869 871|as archive|floor 0
    869 The Restricted Archives|4 exact spot|temple|-|near 871 868|as archive|floor -1
    870 The Spirit Sanctum|4 exact spot|place|-|near 867 868 871|as altar|floor 1
    871 The Vault of Sacraments|4 exact spot|temple|under|near 867 868 869 870 872|as vault|floor -1
     1009 The Matriarchs' Cells|4 exact spot|prison|-|near 1010 1011|ground wall snow
     1010 The Sealed Shelves|4 exact spot|shop|-|near 1009 1011|as stores
     1011 The Slumber Cells|4 exact spot|prison|-|near 1010 1009
    872 The Watcher's Perch|4 exact spot|manor|-|near 867 868 871|as study|floor 2
   462 The Palace of the Holy King|4 exact spot|castle|house|near 457 458 459 460 461 463|as castle|ground snow
    873 The Audience Hall|4 exact spot|temple|-|near 874 875|as throne|floor 0
    874 The King's Chambers|4 exact spot|temple|-|near 873 875|as bed|floor 1
    875 The Listening Room|4 exact spot|castle|-|near 873 874|as altar|floor 0
   459 The Citadel of Temple Knights|4 exact spot|castle|estate|near 457 458 460 461 462 463|as yard|ground snow wall
    863 The Armoury of Named Weapons|4 exact spot|manor|-|near 865 864 866|as hall
    864 The Barracks Halls|4 exact spot|camp|-|near 865 863
    866 The Reliquary of the Purification|4 exact spot|temple|-|near 863|as church|ground wall snow
    865 The Sparring Yards|4 exact spot|camp|-|near 864 863|ground snow
   463 The Pilgrim's Market|4 exact spot|market|-|near 458 459 460 461 462
   461 The Nest|4 exact spot|place|-|near 457 458 459 460 462 463|as hall
  137 Great Silbarell Glacier|3 location|place|-|near 130 151n 142n 78 147|ground river snow
  138 Gustekan Highlands|3 region|place|-|near 130 60s 44s 66 135 144|ground snow
  139 The Heretic Bazaar|4 exact spot|market|-|at 699 131 2 ?
  140 Hidden Elven Enclaves|3 location|place|-|near 128 130 174|ground snow
  141 The Hollowed-Out Mountain|3 location|cave|under|near 128 132|ground snow|at 884 116 2
   464 The Cathedral Cavern|4 exact spot|temple|-|near 465 466 467|as altar
   465 The Echoing Chasm|4 exact spot|cave|-|near 466 464 467|as pit
   466 The Frozen Falls|4 exact spot|lake|-|near 465 464 467|as water|floor -1|ground snow|way ice western
   467 Hidden Cathedral|4 exact spot|temple|under|near 464 465 466|as seat
    876 The Captives' Pens|4 exact spot|prison|-|near 877 878|as cells
    877 The Flesh Workshops|4 exact spot|shop|-|near 876 878|ground wall
    878 Mamma's Chamber|4 exact spot|castle|-|near 877 876|as seat
  142 Inorandum|3 location|city|village|near 151 132w 136e 128nw 137 66 146|ground town2 snow
   468 The Church Quarter|4 exact spot|temple|-|near 469 470|ground snow
   469 The Hallowed Ground|4 exact spot|temple|village|near 470 468|as stone|ground town snow
    880 The Chapel of the First Snow|4 exact spot|temple|estate|ground snow
     1012 The Crypt of the First Snow|4 exact spot|ruin|-|ground wall snow
   470 The Pilgrims' Hostels|4 exact spot|inn|-|near 469 468
  143 Jimuna Volcano|3 location|mountain|-|near 165 152 12 131|ground sand
  144 Kenash Domain|3 location|manor|estate|near 148 134 138 60sw 136 135 145|ground snow woods
   494 The Kenash Manor|4 exact spot|manor|-|ground wall
  145 Leanotte|3 location|village|village|near 148 144 39s 150 146|ground town snow hill
   471 The Avalanche Scar|4 exact spot|mountain|-|near 472 473|ground hill snow
   472 The Pastor's Church|4 exact spot|temple|-|near 471 473
   473 The Rebuilt Square|4 exact spot|market|-|near 472 471|ground snow
  146 Limbus|3 location|village|village|near 151 142 145 150|ground town snow hill|at 1053 188 2
   474 The Healer's House|4 exact spot|village|-|near 476 475
   475 The Mountain Gate|4 exact spot|road|-|near 476 474
   476 The Trial Hall|4 exact spot|manor|-|near 474 475|as hall
  147 Northernmost Prison Tower|3 location|tower|house|near 137 128|ground snow|at 962 150 2
   477 The Sledge Landing|4 exact spot|tower|-|near 479 478|as hall|floor 0|ground wall snow
   478 Vague's Cell|4 exact spot|tower|-|near 479 477|as cell|floor 2
   479 The Wardens' Floor|4 exact spot|castle|-|near 477 478|as beds|floor 1
  148 Orcos Domain|3 location|manor|estate|near 144 134 145 136n 39s 133 135|ground snow woods
   493 The Orcos Stronghold|4 exact spot|castle|-|floor 1
  149 Sacred Mountain Pardochia|3 location|mountain|land|near 458 457 136|ground snow
   483 The Pilgrim's Ascent|4 exact spot|mountain|-|near 482 481 484|at 1143 71 2 deep
   482 The Gate of the Sacred Beast|4 exact spot|mountain|-|near 480 481 483 484|at 1119 64 2 deep
   480 The Frozen Lake|4 exact spot|lake|-|near 484 482|ground snow|at 1094 59 2 deep
   484 The Summit|4 exact spot|mountain|-|near 480 481 482 483|ground snow|at 1115 89 2 deep
   481 Gaddogi's Crevasse|4 exact spot|cave|-|near 483 482 484|at 1139 95 2 deep
  150 Sylphoa|3 location|village|village|near 145se 146nw|ground snow woods|at 1116 205 2
   485 The Dreaming Square|4 exact spot|market|-|near 487 486|ground snow
   486 The Elf's Refuge|4 exact spot|village|-|near 485 487|as home
   487 The Knights' Camp|4 exact spot|camp|-|near 485 486|ground snow
  151 Vast Eder Snowfield|3 location|place|land|near 142 130s 137s 136e 132w 146 153|ground snow
   489 The Kneeling Stones|4 exact spot|temple|-|near 488w|ground snow|at 989 172 2 deep
   488 The Spire Field|4 exact spot|tower|-|near 489e|ground snow|at 964 175 2 deep
  152 Zesperga|3 location|city|village|near 165sw 143w 131|ground town2 hill
   490 The Hot Springs|4 exact spot|heal|-|near 491 492|ground snow
   491 The Vent Market|4 exact spot|market|-|near 490 492
   492 The Volcano Road|4 exact spot|road|-|near 490 491
  153 The Foxlight Glens|3 location|mountain|wild|near 151s 128n|ground snow hill|at 939 119 2
   496 The Cloudberry Slopes|4 exact spot|forest|-|near 502 498|as garden|ground snow
   497 The Glacier Tongue|4 exact spot|mountain|-|near 499 498|as crag|ground river snow
   498 The Hushwood|4 exact spot|forest|wild|near 500 501 499 502 504e 496 497|as grove|ground snow woods hill|way snow forest
    884 The Blight's Grove|4 exact spot|forest|-|near 885 886|as grove|ground snow|way wood snow
    885 The Listening Pine|4 exact spot|forest|-|near 884 886|ground snow
    886 The Trap Lines|4 exact spot|road|-|near 884 885|as path|ground snow|way wood
   499 The Lantern Spire|4 exact spot|tower|house|near 500 498 502w 497|as tower|ground snow
    887 The Crown Chamber|4 exact spot|tower|-|near 889|as altar|floor 3|ground snow
    888 The Drowned Hall|4 exact spot|tower|-|near 890 889|as vault|floor -1|ground snow
    889 The Singing Stair|4 exact spot|tower|-|near 888 887|as stair|floor 1|ground wall snow
    890 The Spirit-Door|4 exact spot|tower|-|near 888|as hall|floor 0
   500 Lantern Vale|4 exact spot|village|village|near 501 498 499 505|as row|ground snow hill|way last snow
    891 The Cairn Field|4 exact spot|place|-|near 899 895
    939 The Coldbrook House|4 exact spot|village|house|near 895 940e|as home|ground snow
     1060 The Net Loft|4 exact spot|place|-|near 1059|as store|floor 1
     1059 The Workroom|4 exact spot|place|-|near 1060|as work|floor 0|ground snow
    892 The Drying Racks|4 exact spot|shop|-|near 894 901|ground hill
    893 The Elder's Hut|4 exact spot|village|-|near 898 895
    894 The Hide Lodge|4 exact spot|shop|-|near 903 892|as store|ground wall snow
    895 The Lantern Row|4 exact spot|city|-|near 898 901 893 900 891 903 896 897 902 939 938 943 942 941 940|ground snow
    896 The Lantern Workshop|4 exact spot|shop|-|near 895 897|ground wall snow
    938 The Longwind House|4 exact spot|village|house|near 895 943|as home|ground snow
     1057 The Common Room|4 exact spot|place|-|near 1058|as living|floor 0|ground snow
     1058 The Sleeping Shelf|4 exact spot|place|-|near 1057|as beds|floor 0
    897 The Mask-Maker's Hut|4 exact spot|village|-|near 896 895|ground snow
    943 The Midwife's House|4 exact spot|village|house|near 895 938|ground snow
     1067 The Front Room|4 exact spot|place|-|near 1068|as living|floor 0
     1068 The Sick Room|4 exact spot|place|-|near 1067|as sick|floor 0
    942 The Rimehart House|4 exact spot|village|house|near 895 941|as home|ground snow
     1066 The Block Cellar|4 exact spot|place|-|near 1065|as store|floor -1|ground snow
     1065 The Slate Hall|4 exact spot|place|-|near 1066|as living|floor 0
    898 The Shrine House|4 exact spot|temple|house|near 899 895 893 902|floor -1|ground snow
     1046 The Ice Cellar|4 exact spot|shop|-|near 1048|as store|floor -1|ground wall snow
     1047 The Keepers' Room|4 exact spot|temple|-|near 1048 1050|as bed|floor 0
     1048 The Lantern Room|4 exact spot|temple|-|near 1047 1049 1046|as altar|floor 0|ground wall snow
     1049 The Loft|4 exact spot|place|-|near 1048|as store|floor 50
     1050 The Tablet Room|4 exact spot|temple|-|near 1047|as archive|floor 0
    899 The Shrine-Stone|4 exact spot|place|-|near 898 891|ground snow
    900 The Sledding Slope|4 exact spot|mountain|-|near 895 901 904|ground hill snow
    901 The Smokehouse|4 exact spot|shop|-|near 895 900 903 892|ground snow
    902 The Snow Tunnels|4 exact spot|cave|-|near 895 898|ground snow
    903 The Trade House|4 exact spot|market|house|near 895 901 894 904|as store|ground snow
     1051 The Fur Store|4 exact spot|shop|-|near 1053 1052|as store|floor 0|ground snow
     1052 The Ridge Store|4 exact spot|shop|-|near 1053 1051|as store|floor 0
     1053 The Tally Room|4 exact spot|place|-|near 1051 1052|as office|floor 0
    904 The Watch Drift|4 exact spot|tower|-|near 903 900|ground snow
    941 The Whitecrest House|4 exact spot|village|house|near 895 942|as home|ground snow
     1064 The Back Room|4 exact spot|market|-|near 1063|as work|floor 0
     1063 The Parlor|4 exact spot|place|-|near 1064|as parlor|floor 0
    940 Yankis's Hut|4 exact spot|village|house|near 895 939|ground snow
     1062 The Locked Cellar|4 exact spot|place|-|near 1061|as store|floor -1
     1061 The Main Room|4 exact spot|place|-|near 1062|as living|floor 0
   501 The Mirror Tarn|4 exact spot|lake|wild|near 500 498 505|as pool|ground snow sea75|way frozen lake
    905 The Clay Bank|4 exact spot|mountain|-|near 907|as crag|ground sea180 snow
    906 The Fishing Holes|4 exact spot|port|-|near 907 908|ground snow
    907 The Ice Bath|4 exact spot|heal|-|near 906 908 905|ground snow
    908 The Ice-Cutting Ground|4 exact spot|lake|-|near 906 907|as pool
   502 The Ridge Pass|4 exact spot|road|wild|near 498 499e 503 496|as crag|ground snow hill|way west
    909 The Ice Gully|4 exact spot|mountain|-|near 911|ground snow
    910 The Moon Market|4 exact spot|camp|-|near 911|as camp
    911 The Storm Shelter|4 exact spot|village|-|near 909 910|as home|ground hill
   503 Rimehold|4 exact spot|cave|under|near 502|as pit|ground snow|way snow
    912 The Deep Store|4 exact spot|shop|-|near 919|as stores|ground wall
    913 The Fox Gallery|4 exact spot|road|-|near 914 915|as way|ground snow
    914 The Glacier Mouth|4 exact spot|cave|-|near 919 913 925|as mouth
    915 The Herb Cave|4 exact spot|farm|-|near 919 924 913|as roots|ground snow
    916 The Ice Galleries|4 exact spot|village|under|near 919|as homes|ground snow
     1054 The Eldest's Chamber|4 exact spot|castle|-|near 1055 1069|as seat
     1055 The Empty Chambers|4 exact spot|manor|-|near 1054|as hall
     1069 The Holy Maiden's Chamber|4 exact spot|temple|-|near 1054 1070|as altar
     1070 The Pass-Warden's Chamber|4 exact spot|village|-|near 1069|as homes
    917 The Kiln Cave|4 exact spot|shop|-|near 922 923 924|as forge|ground snow
    918 The Lesson Cave|4 exact spot|manor|-|near 919 921|as hall
    919 The Long Hall|4 exact spot|castle|-|near 920 925 914 916 915 912 918 922|as seat
    920 The Pact Stones|4 exact spot|temple|-|near 919 921|as altar
    921 The Rime Archive|4 exact spot|shop|-|near 918 920|as stores
    922 The Rime Workshop|4 exact spot|shop|-|near 919 917|as forge
    923 The Silver Seam|4 exact spot|mine|under|near 917|as pit
     1056 The Old Workings|4 exact spot|castle|-|ground snow
    924 The Steam Pool|4 exact spot|lake|-|near 917 915|as water|ground snow
    925 The Wardens' Post|4 exact spot|manor|-|near 919 914|as hall
   504 Silverbell|4 exact spot|ruin|village|near 498 505|as ruin|ground snow ruins|way eastern
    926 The Ash Lanes|4 exact spot|ruin|-|near 927 929 928|as ruin|ground snow
    927 The Barrows|4 exact spot|ruin|-|near 926 929|ground snow
    928 The Broken Shrine|4 exact spot|ruin|-|near 926 929|as ruin|ground wall
    929 The Empty Bell Frame|4 exact spot|place|-|near 926 927 928|as stone|ground snow
   505 The Sledge Track|4 exact spot|road|wild|near 500 501 504e|as path|ground snow
    930 The Glen Mouth|4 exact spot|road|-|near 931|as path|ground snow
    931 The Stalker Narrows|4 exact spot|mountain|-|near 930|as crag|ground snow
  154 Kazahana|3 location|temple|wild|near 126 133 451|ground snow hill|at 1142 146 2
   510 The Chime Grove|4 exact spot|forest|-|near 509|ground snow
   506 The Hidden Way|4 exact spot|road|-|near 507|ground snow
   511 The Purifying Falls|4 exact spot|river|-|near 507 513 508|ground snow
   507 The Snow Terraces|4 exact spot|farm|-|near 506 509 511 512 508|ground snow
   508 The Still Tarn|4 exact spot|lake|-|near 507 511|ground snow
   509 The Torii Stair|4 exact spot|road|-|near 507 513 510|as gate|ground snow
   512 The Vigil Ledges|4 exact spot|mountain|-|near 507
   513 The White Shrine|4 exact spot|temple|estate|near 509 511|ground snow
    934 The Dance Stage|4 exact spot|place|-|near 933 932|as stone|ground snow
    932 The Ice Font|4 exact spot|lake|-|near 933 934|as pool
    936 The Inner Sanctum|4 exact spot|temple|-|near 933 937|as church
    944 The Maidens' Hall|4 exact spot|manor|-|near 935|as wing
    937 The Moon Pavilion|4 exact spot|manor|-|near 936|as wing|ground snow
    935 The Tablet Hall|4 exact spot|manor|-|near 933 944|as wing
    933 The Worship Hall|4 exact spot|manor|-|near 932 934 935 936|as hall|ground snow
 12 Kararagi|2 nation|nation|land|near 143nw 8e 10n 9s|aka Kararagi City-States; City-States of Kararagi|floor -1|ground river hill snow sand
  65 The Concord Roads|3 travel infrastructure|school|-|near 142 130 178 54 136 457 138|ground river snow|also 63 64 66
  69 The Drug Dens|4 exact spot|slum|-|ground wall|also 67 68 70
  73 Giant Historical Sites|3 location|place|-|near 37 106 164|also 71 72 74
  77 Great Tigracy River|3 location|river|-|near 137 130 49 52 178 98 302|ground sea-1 river snow|also 75 76 78
  81 Succubus Safe House Network|4 exact spot|cave|-|floor -1|also 79 80 82
  155 Agzadd Canyon|3 region|place|-|near 168 161 164|ground river wall|at 572 381 3
  156 Banan Grasslands|3 region|place|-|near 173 181 158
  157 Dead Plains|3 region|place|-|near 164 174 165
  158 Eighth City Moriya|3 location|city|village|near 168 161 156 173 546|aka Moriya|ground town2 woods hill|at 506 428 3
   517 The Leaf-Watch Tower|4 exact spot|tower|-|near 519 520 546|ground hill
   518 The Shinobi Supply House|4 exact spot|shop|-|near 519 520|as store
   519 The Timber Yards|4 exact spot|camp|-|near 520 517 518|as yard
   520 The Woodcutters' Lodge|4 exact spot|shop|-|near 519 518 517|as forge
  159 Fifth City Outou|3 location|city|village|near 166e 181n 112s 177|aka Outou|ground town2 sea180
   521 The Driftwood Market|4 exact spot|market|-|near 522 523
   522 The Last Pier|4 exact spot|port|-|near 521 523
   523 The Roaring Tavern|4 exact spot|inn|-|near 522 521|ground wall
  160 First City Kyo|3 location|capital|village|near 173w 168se 161se 164n 167 170|aka Kyo|ground town2 sea135
   524 The Brokers' Row|4 exact spot|city|-|near 527 526 525
   525 The Council Hall|4 exact spot|manor|house|near 524 516 526 527
    945 The Chamber of Ten|4 exact spot|place|-|near 947 946|as quest|floor 1
    946 The Great Merchant's Office|4 exact spot|place|-|near 945 947|as office|floor 1
    947 The Petitioners' Gallery|4 exact spot|shop|-|near 945 946|as hall|floor 0|ground wall
   516 Demi-Human Integration Districts|4 exact spot|city|-|near 525 562 587 585|as row|also 514 515
   526 The Great Merchant's Residence|4 exact spot|manor|estate|near 525 527 524|ground wall
    948 The Dinner Pavilion|4 exact spot|manor|-|near 950 949|as wing
    949 The Inner Garden|4 exact spot|forest|-|near 950 948|ground wall
    950 The Reception Pavilion|4 exact spot|manor|-|near 948 949|as wing
   527 The Lakeside Market|4 exact spot|market|-|near 524 526 525
  161 Fourth City Fusumi|3 location|city|village|near 168 160nw 178e 91s 158 155|aka Fusumi|ground town2 hill
   528 The Grand Bathhouses|4 exact spot|heal|-|near 529 530
   529 The Ryokan Row|4 exact spot|city|-|near 528 530
   530 The Sakura Promenade|4 exact spot|forest|-|near 528 529|as garden|ground snow
  162 Fox-Human Hidden Communities|3 location|place|-|ground sand
  163 Hozuki|3 location|village|village|near 166n 170e|ground town sand hill|at 432 614 3
   532 The Caravan Court|4 exact spot|camp|-|near 531 533|as camp|ground wall
   541 Kohaku House|4 exact spot|manor|house|near 533 540|ground sand
    954 The Household Rooms|4 exact spot|place|-|near 953 955|as beds|floor 1
    953 The Lantern Garden|4 exact spot|desert|-|near 951 954|as garden|floor 0|ground wall sand
    952 The Ledger Room|4 exact spot|place|-|near 951|as office|floor 0
    951 The Receiving Hall|4 exact spot|forest|-|near 953 952|as quest|floor 0|ground snow
    955 The Sun Terrace|4 exact spot|city|-|near 954|as garden|floor 2|ground sand
   539 The Lampwrights' Row|4 exact spot|city|-|near 533
   533 The Lantern Street|4 exact spot|city|-|near 531 532 534 539 535 541 540|ground hill
   534 The Night Market|4 exact spot|market|-|near 533 535|ground river
   537 The Oasis|4 exact spot|lake|-|near 538 536|as pool|ground hill
   540 The Shrine of Nine Lights|4 exact spot|temple|-|near 541 533|ground wall
   538 The Sokasu Terraces|4 exact spot|farm|-|near 537
   536 The Sunwater Baths|4 exact spot|heal|-|near 535 537|ground snow
   535 The Tea-House Lane|4 exact spot|city|-|near 533 534 536|as row
   531 The Vermilion Arch|4 exact spot|road|-|near 532 533|as gate
  164 Garagara Sand Steppe|3 location|desert|-|near 165n 175w 174e 160s 173sw 73 155 157 171|ground sand
  165 Girall Crimson Dunes|3 location|desert|-|near 175w 164s 152ne 143 157 172|ground sand
  166 Horohoro Desert|3 location|desert|-|near 159w 91se 170 177 176 163|ground sand
  167 The Kararagi Underground|3 location|cave|under|near 160 173 178|floor -1|at 562 424 3
   542 The Altar Shelf|4 exact spot|temple|-|near 545 543 544
   543 The Echoing Sinks|4 exact spot|cave|-|near 545 542 544|as pit
   544 Hidden Cathedral|4 exact spot|temple|under|near 542 543 545|as seat
    956 The Hall of the Forgotten|4 exact spot|manor|-|near 958 957
    957 The Hunting Tunnels|4 exact spot|road|-|near 958 956|floor -1|ground wall
    958 The Siblings' Den|4 exact spot|cave|-|near 956 957
   545 The Sunken Foundations|4 exact spot|ruin|-|near 543 542 544|as tomb
  168 Magolya Plateau|3 location|mountain|land|near 161 158 160nw 155 178e|ground hill snow
   546 Cragrell Moving Forest|3 location|forest|land|near 180 158 517|ground hill
    959 Shinobi Village|4 exact spot|village|village|near 180|ground woods|at 601 428 3 deep
     1071 The Contract House|4 exact spot|manor|-|near 1072 1073|as hall|ground wall
     1072 The Rope Bridges|4 exact spot|road|-|near 1071 1073|as path
     1073 The Training Canopy|4 exact spot|camp|-|near 1072 1071
  169 Nanou|3 location|city|village|near 170|ground town|at 459 584 3
   547 The Border Road|4 exact spot|road|-|near 549 548
   548 The Burial Field|4 exact spot|ruin|-|near 549 547s
   549 The Silent Square|4 exact spot|market|-|near 548 547s
  170 Ninth City Sunagi|3 location|city|village|near 166 169 160 176 163w|aka Sunagi|ground town2 sand|at 490 613 3
   550 The Caravanserai|4 exact spot|inn|-|near 553 552 551|as inn|floor 0|ground wall sand
   551 The Glass Kilns|4 exact spot|shop|-|near 550 552|ground sand
   552 The Salt Exchange|4 exact spot|market|-|near 550 553 551|as market|ground sand
   553 The Well-House|4 exact spot|lake|-|near 550 552|as pool
  171 Razcrew|3 location|village|village|near 173 174 164|ground town|at 469 295 3
   554 The Caravan Inns|4 exact spot|inn|-|near 555 556|as inn|ground wall
   555 The Holding Pens|4 exact spot|camp|-|near 556 554
   556 The Moneylenders' Row|4 exact spot|city|-|near 555 554
  172 Reize's Village|3 location|village|village|near 175nw 165|ground snow ruins|at 343 271 3
   557 The Burnt Frames|4 exact spot|ruin|-|near 558 559|as ruin|ground snow
   558 The Collapsed Well|4 exact spot|place|-|near 557 559|as stone|ground snow
   559 The Survivors' Graves|4 exact spot|ruin|-|near 557 558
  173 Second City Banan|3 location|city|town|near 160e 156 181sw 164n 167 158 171|aka Banan
   568 Magoji Palace|4 exact spot|castle|house|near 569 566
    960 The Rock Garden|4 exact spot|manor|-|near 961 962|as garden|floor 0
    961 The Tatami Halls|4 exact spot|castle|-|near 960 962|as parlor|floor 0
    962 The Waiting Antechambers|4 exact spot|place|-|near 961 960|as parlor|floor 0
   569 The Merchant District|4 exact spot|city|-|near 565 560 571 561 568 566 567 564
   562 The Destitute Quarter|4 exact spot|city|-|near 515 567|floor -1
   1084 The Disposal Site|4|place|-|as ruin|listed|id world of od lagna > kararagi > second city banan > stub disposal site
   566 Halibel's House|4 exact spot|ruin|-|near 569 568|as mansion
   560 The Bathhouse|4 exact spot|place|-|near 569 570|as bath
   571 The Western Tavern|4 exact spot|inn|-|near 569 564
   561 The Black Bank|4 exact spot|place|-|near 569 567|as mansion|ground snow
   515 Demi-Human Integration Districts|4 exact spot|city|-|near 525 562 587 585|also 514 516
   563 The Elementary School|4 exact spot|school|-|near 570 564|as quad
   564 The Employment Agency|4 exact spot|city|-|near 571 569 563
   565 The Golden Crane Curiosities|4 exact spot|shop|-|near 569
   567 The Hyena Circuit|4 exact spot|place|-|near 562 569 561|as ruin
   570 The Park|4 exact spot|city|-|near 563 560
  174 Seventh City Tenmitsu|3 location|city|village|near 10 140 164 157 171 131|aka Tenmitsu|floor -1|ground town2 snow
   572 The Melting Pot Tavern|4 exact spot|inn|-|near 574 573
   573 The Refugee Ward|4 exact spot|camp|-|near 574 572|as camp
   574 The White Tollgate|4 exact spot|road|-|near 572 573|ground snow
  175 Sixth City Azamiki|3 location|port|village|near 172 165ne 164e|aka Azamiki|floor -1|ground town2 snow sea225
   575 The Frost Pier|4 exact spot|port|-|near 576 577|ground sea-1
   576 The Shaded Market|4 exact spot|market|-|near 575 577|floor -1
   577 The White Lantern Inn|4 exact spot|inn|-|near 575 576
  176 Sword Eagle Tribe Village|3 location|village|village|near 166 170|ground sand hill|at 429 555 3
   578 The Cliff Stairs|4 exact spot|road|-|near 579 580|ground sand
   579 The Eyries|4 exact spot|tower|-|near 578 580|ground sand
   580 The Trading Ledge|4 exact spot|market|-|near 579 578|as market|ground sand
  177 Tenth City Kurogane|3 location|city|village|near 159 166 112 424|aka Kurogane|ground town2 wall hill|at 311 596 3
   581 The Border Forges|4 exact spot|shop|-|near 584 583
   582 The Iron Gate|4 exact spot|road|-|near 584 583|ground wall
   583 The Scar Market|4 exact spot|market|-|near 581 582 584|ground wall
   584 The Sellsword Hall|4 exact spot|manor|-|near 581 583 582|as hall
  178 Third City Ivada|3 location|city|town|near 8 179 49 77 161 167 168 24 52 65|aka Ivada
   585 The Border Tollgate|4 exact spot|city|-|near 590 514 587
   514 Demi-Human Integration Districts|4 exact spot|city|-|near 525 562 587 585|also 515 516
   586 The Golden Coin Tavern|4 exact spot|inn|-|near 588 589 587|floor 1
   587 The Hoshin Conservatory|3 location|school|estate|near 585 514 586 588 589 590|as quad
    963 The Appraisal Courts|4 exact spot|manor|-|near 964 965 966|as hall
    964 The Exchange Hall|4 exact spot|market|-|near 963 965 966|as market
    965 The Patron Houses|4 exact spot|city|-|near 963 964 966|as row
    966 The Workshop Rows & Night Market|4 exact spot|shop|-|near 963 964 965|as forge|ground snow
   588 Hoshin Trading Company Main Branch|4 exact spot|manor|house|near 590 589 586 587|as mansion|floor 1
    967 Anastasia's Office|4 exact spot|slum|-|near 969 968|as office|floor 2
    968 The Strong Rooms|4 exact spot|place|-|near 969 967|as vault|floor -1
    969 The Trading Floor|4 exact spot|place|-|near 967 968|as quest|floor 0
   589 The Iron Fang Garrison|4 exact spot|castle|village|near 588 586 587|ground wall
    970 The Liger Stables|4 exact spot|camp|-|near 972 971
    971 The Mess Hall|4 exact spot|manor|-|near 972 970|as hall
    972 The Training Yard|4 exact spot|camp|-|near 971 970
   590 The Warehouse District|4 exact spot|place|-|near 585 588 587
  179 Wolf-Human Diaspora Network|3 location|village|-|near 180 178
  180 Wolf-Humans' Hidden Village|4 exact spot|village|village|near 546 179 959|ground woods hill
   591 The Elders' Lodge|4 exact spot|inn|-|near 593 592|ground wall
   592 The Hidden Trails|4 exact spot|road|-|near 591 593|as path
   593 The Oath Stone|4 exact spot|place|-|near 591 592|as stone|ground snow
  181 Zarestia's Bed|3 location|cave|land|near 173ne 159s 156
   594 The Inner Sanctum|4 exact spot|cave|-|at 289 443 3 deep
 9 Vollachia|2 nation|nation|land|near 20 29 8n 12nw|aka Sacred Vollachian Empire; Holy Vollachian Empire; Vollachian Empire; Sacred Vollachia Empire; Volakia; Volakian Empire|ground river hill wall sand
  64 The Concord Roads|3 travel infrastructure|school|-|near 142 130 178 54 136 457 138|ground river snow|also 63 65 66
  68 The Drug Dens|4 exact spot|slum|-|ground wall|also 67 69 70
  72 Giant Historical Sites|3 location|place|-|near 37 106 164|also 71 73 74
  76 Great Tigracy River|3 location|river|-|near 137 130 49 52 178 98 302|ground sea-1 river snow|also 75 77 78
  80 Succubus Safe House Network|4 exact spot|cave|-|floor -1|also 79 81 82
  83 The Abellux Domain|3 location|manor|estate|near 20 116 95 106 87|ground swamp
   355 Abellux Castle|4 exact spot|castle|house|near 116 20
    758 The Great Hall|4 exact spot|castle|-|near 759 760|as quest|floor 0
    759 The Outer Walls|4 exact spot|swamp|-|near 758 760|as blank|floor 0
    760 The Young Lord's Study|4 exact spot|tower|-|near 759 758|as study|floor 1
  84 The Abyss|3 location|cave|-|near 105 108n 123 94 404
  85 Averyk|3 location|village|village|near 111n 100nw 122e 112
   356 The Crossroads Inn|4 exact spot|inn|-|near 358 357|floor 1
   357 The Flying Dragon Field|4 exact spot|camp|-|near 356 358|as yard
   358 The Muster Stone|4 exact spot|place|-|near 356 357
  86 Beast People Clan Territories|3 location|forest|-|near 122 97 88 106|ground river
  87 The Benedict Domain|3 location|manor|estate|near 110s 96w 83e 48ne 95 120
   359 Benedict Manor|4 exact spot|manor|house|ground wall
    761 The Princess's Rooms|4 exact spot|place|-|near 762 763|as bed|floor 1
    762 Sandra's Rooms|4 exact spot|place|-|near 761 763|as bed|floor 1
    763 The Walled Court|4 exact spot|manor|-|near 762 761|as garden|floor 0|ground wall
  88 Buddheim Jungle|3 location|forest|land|near 103w 102nw 106w 89s 86
   362 Shudrak Village|4 exact spot|village|village|near 361 360w|ground woods
    767 The Cage|4 exact spot|camp|-|near 768 769 771 770|as yard
    768 The Canopy Platforms|4 exact spot|forest|-|near 769 771 767 770|as grove
    769 The Fire Pits|4 exact spot|camp|-|near 768 771 767 770|as camp
    770 The Hearth Lodge|4 exact spot|inn|-|near 768 769 771 767
    771 The Ritual Ground|4 exact spot|place|-|near 768 769 767 770|as stone
   361 Graveyard of Nameless Monarchs|4 exact spot|ruin|-|near 362 360
   360 Imperial Encampment|4 exact spot|camp|camp|near 361 362e 103w|ground woods|at 1445 813 1 deep
    764 The Command Tent|4 exact spot|camp|-|near 765 766
    765 The Stockade|4 exact spot|camp|-|near 764 766
    766 The Surgeon's Tent|4 exact spot|camp|-|near 764 765
  89 Chaosflame|3 location|city|village|near 88n 103nw|aka Demon City Chaosflame; Kaosflame|ground town2
   365 Crimson Lapis Castle|4 exact spot|castle|house|near 364 366 367 777 363|aka Red Lapis Castle|ground wall
    772 The Servants' Hall|4 exact spot|castle|-|near 774 773|as beds|floor 0
    773 The Upper Keep|4 exact spot|castle|-|near 774 772|as living|floor 2
    774 The Waiting Chamber|4 exact spot|castle|-|near 773 772|as parlor|floor 1
   367 The Warehouse|4 exact spot|shop|-|near 366 364 365 363
   366 The Tower|4 exact spot|tower|house|near 365 367 364 363
    775 The Crooked Stair|4 exact spot|tower|-|near 776 777|as stair|floor 1
    776 The Lantern Arch|4 exact spot|market|-|near 775 777|as hall|floor 0
    777 The Tower Roof|4 exact spot|tower|-|near 776 775 365|as blank|floor 51
   364 The City Streets & Plaza|4 exact spot|market|-|near 365 366 367 363
   363 The Crossed Tails Inn|4 exact spot|inn|-|near 364 365 366 367
  90 The Crimson Lyceum|3 location|school|estate|near 106n 103|ground wall hill|at 1286 768 1
   368 The Iron Yards & Barracks Rings|4 exact spot|camp|-|near 369 370 371
   369 The Pits|4 exact spot|cave|-|near 368 370 371|ground hill
   370 The Shrine of the Nameless|4 exact spot|temple|-|near 368 369 371
   371 The Wall of Standing|4 exact spot|place|-|near 368 369 370|as stone
  91 The Dracroy Domain|3 location|manor|estate|near 122s 118se 107sw 98e 166nw 161 115s|ground sand hill
   372 Dracroy Castle|4 exact spot|castle|house|ground sand
    778 The Countess's Study|4 exact spot|castle|-|near 779 780|as study|floor 1
    779 The Scarred Hall|4 exact spot|castle|-|near 780 778|as quest|floor 0
    780 The Squadron Roosts|4 exact spot|place|-|near 779 778|as blank|floor 51
  92 Faradar|3 location|village|village|near 101w 103ne 119 93|ground ruins
   373 The Eye Shrine|4 exact spot|temple|-|near 375 374
   374 The Mended House|4 exact spot|village|-|near 375 373|as home
   375 The Ruined Lanes|4 exact spot|ruin|-|near 373 374|as ruin
  93 Faradar Savanna|3 region|village|-|near 92 94 102
  94 Forest of Caged Insects|3 region|forest|-|near 105 84 93
  95 The Forgotten Substructure|3 location|cave|under|near 98 87 83|at 1023 590 1
   376 The Ash Galleries|4 exact spot|road|-|near 378 379 377|as way
   377 Hidden Cathedral|4 exact spot|temple|under|near 376 378 379|as altar
    781 The Formation Hall|4 exact spot|temple|-|near 783 782|as altar
    782 The Gospel Room|4 exact spot|shop|-|near 781 783|as stores
    783 The Vacant Seat|4 exact spot|castle|-|near 781 782|as seat
   378 The Iron Vaults|4 exact spot|shop|-|near 376 379 377|as gold
   379 The Obsidian Dais|4 exact spot|castle|-|near 376 378 377|as seat
  96 Gairahal Tropics|3 location|lake|-|near 98n 87e 110se 120 24n 104|ground river
  97 Gariu Heights|3 location|mountain|-|near 111 100w 117 115 86 109 122 107
  98 Garkla|3 location|castle|village|near 8 76 24 95 96 91 104se 114e|floor -1|ground town2 wall hill
   381 The Great Fortress|4 exact spot|castle|house|near 384 385 380 383 382
    787 The Command Room|4 exact spot|castle|-|near 788 789|as study|floor 2|ground wall
    788 The Conference Room|4 exact spot|mountain|-|near 787 789|as office|floor 2|ground wall
    789 Vincent's Office|4 exact spot|city|-|near 788 787|as office|floor 3
   384 The Ramparts|4 exact spot|tower|-|near 381 385 380 383 382|as tower|ground wall
   385 The Shelters|4 exact spot|shop|-|near 381 384 380 383 382|as store|floor -1
   380 The Blood Pits|4 exact spot|arena|under|near 381 384 385 383 382|as arena|floor -1
    784 The Betting Gallery|4 exact spot|manor|-|near 785 786|as hall
    785 The Fighting Pit|4 exact spot|cave|-|near 784 786|ground wall
    786 The Holding Cages|4 exact spot|prison|-|near 785 784
   382 Kurgan's Stand|4 exact spot|place|-|near 380 381 384 385 383|as stone|ground wall
   383 The Lower Town|4 exact spot|city|-|near 380 381 384 385 382|ground wall
  99 Ginunhive|3 location|arena|estate|near 109 100e|aka Gladiator Island; Gladiator Island Ginunhive|ground isle
   1081 The Healing Room|4|village|-|as home|listed|id world of od lagna > vollachia > ginunhive > stub healing room
   393 The Waste Disposal Site|4 exact spot|cave|-|near 387 109 392 386|as pit
   390 The Library|4 exact spot|manor|-|near 387 392 386|as hall
   387 Barracks & Infirmary|4 exact spot|manor|house|near 388 389 390 391 392 393 798 386|as yard
    790 The Cell Blocks|4 exact spot|place|-|near 791 792|as cell|floor 0
    791 The Infirmary|4 exact spot|heal|-|near 790 792|as sick|floor 0
    792 The Mess Hall|4 exact spot|place|-|near 790 791|as dining|floor 0
   388 The Control Tower|4 exact spot|tower|house|near 389 391 387 392 386|as tower
    793 The Bridge Mechanism|4 exact spot|road|-|near 794 795|as work|floor 1
    794 The Sealed Door|4 exact spot|tower|-|near 793 795|as hall|floor 0
    795 The Signal Room|4 exact spot|island|-|near 794 793 109|as office|floor 2
   386 The Drawbridge|4 exact spot|road|-|near 387 388 389 390 391 392 393 410|as gate
   389 The Island Chief's Office|4 exact spot|manor|-|near 391 388 387 392 386|as mansion
   391 The Observation Decks|4 exact spot|mountain|-|near 389 388 109 387 392 386|as crag
   392 The Sparka Arena|4 exact spot|arena|estate|near 387 388 389 390 391 393 386|as arena
    796 The Arena Floor|4 exact spot|arena|-|near 798 797
    797 The Beast Pens|4 exact spot|camp|-|near 796 798
    798 The Gate Tunnels|4 exact spot|road|-|near 796 797 387|as gate
  100 Glarasia|3 location|city|village|near 109 99w 97e 111se 112nw 85 107|ground town2 wall sea180
   394 The Ferries|4 exact spot|port|-|near 396 395 109 410w|ground sea-1
   396 The Street of Anvils|4 exact spot|shop|-|near 394 395
   395 The Garrison|4 exact spot|castle|estate|near 394 396|ground wall
    799 The Checkpoint Gate|4 exact spot|road|-|near 801 800
    800 The Commander's Tower|4 exact spot|tower|-|near 799 801
    801 The Drill Yards|4 exact spot|camp|-|near 799 800|as yard
  101 Godlait Waterfall|3 location|river|-|near 92e 108nw 119|ground river
  102 The Godwin Domain|3 location|manor|estate|near 116n 88e 106w 103sw 93
   397 Godwin Manor|4 exact spot|manor|estate|ground wall
    802 The Empty Barracks|4 exact spot|camp|-|near 803 804|as yard
    803 The Pruned Garden|4 exact spot|forest|-|near 802 804
    804 The Still Room|4 exact spot|manor|-|near 803 802|as wing
  103 Guaral|3 location|city|town|near 88e 106nw 102n 89s 90 92 360e|ground wall
   399 City Hall|4 exact spot|manor|house|near 401 400 402 398 403|floor 1
    805 The Basement Cells|4 exact spot|city|-|near 806 808 807|as cell|floor -1
    806 The Mayor's Chamber|4 exact spot|road|-|near 808 805 807|as office|floor 1
    807 The Roof|4 exact spot|city|-|near 806 808 805|as blank|floor 51|ground wall
    808 The Treasury|4 exact spot|city|-|near 806 805 807|as vault|floor 0
   401 The Large Mansion|4 exact spot|manor|house|near 399 400 402 398 403
    809 The Bathhouse|4 exact spot|manor|-|near 810 811|as baths|floor 0
    810 Priscilla's Chambers|4 exact spot|place|-|near 809 811|as bed|floor 1
    811 The Retainers' Rooms|4 exact spot|castle|-|near 809 810|as beds|floor 1
   400 The Gates|4 exact spot|city|-|near 399 401 402 398 403|ground wall
   398 The Barracks Quarter|4 exact spot|castle|-|near 399 400 401 402 403|ground wall
   402 The Market Street|4 exact spot|market|-|near 399 400 401 398 403
   403 The Sickhouse|4 exact spot|city|-|near 399 400 401 402 398
  104 The Imperial Highway|3 route|road|-|near 110 98 96 120
  105 Insect Cage Tribe Village|3 location|village|village|near 84 108n 94|ground woods
   404 The Abyss Path|4 exact spot|road|-|near 406 405 84
   405 The Binding Lodge|4 exact spot|manor|-|near 406 404|as hall
   406 The Hidden Houses|4 exact spot|village|-|near 405 404|as home
  106 Kraukraun Grasslands|3 location|forest|-|near 88e 102e 83n 103s 116ne 90s 72 86
  107 Kunohelemente|3 location|village|village|near 97 100 122 117 111 91 115sw|ground hill
   407 The Goat Terraces|4 exact spot|farm|-|near 408 409|ground hill wall
   408 The Hill Market|4 exact spot|market|-|near 407 409|ground hill
   409 The Sky Watch|4 exact spot|tower|-|near 407 408
  108 Lake Penelope|3 location|lake|-|near 84s 118n 110ne 122w 101se 105 119 121n
  109 Lake Violane|3 region|lake|land|near 99 100 97 393 391 394 795
   410 The Landing Tower|4 exact spot|tower|-|near 386 394e|at 306 799 1 deep
  110 Lupugana|3 location|capital|town|near 87n 120n 96nw 118w 108sw 122 119 104nw 114n|aka Lupghana; Imperial Capital; Imperial Capital Lupghana; Imperial Capital Lupugana|floor -1|ground wall
   416 The Crystal Palace|4 exact spot|castle|house|near 415 417 418 419 420 411 414 413 412|floor -1
    825 Throne Room|4 exact spot|castle|-|near 820 822 823 824 826 827 821|as throne|floor 1
    822 The Magic Crystal Cannon|4 exact spot|castle|-|near 825 826 827 821|as work|floor 3
    827 Underground Cathedral|4 exact spot|temple|-|near 820 822 823 824 825 826 821|as altar|floor -1|ground wall
    820 The Guest Chambers|4 exact spot|castle|-|near 825 824 827 821|as guest|floor 1
    821 The Hall of the Nine|4 exact spot|place|-|near 820 822 823 824 825 826 827|as office|floor 0
    823 The Palace Dungeon|4 exact spot|castle|-|near 827 826 825 821|as cell|floor -1
    824 The Palace Library|4 exact spot|castle|-|near 820 825 827 821|as archive|floor 0
    826 The Treasury|4 exact spot|castle|-|near 823 827 825 822 821|as vault|floor -1
   415 Berstetz's Mansion|4 exact spot|manor|house|near 416 417 418 419 420 411 414 413 412|ground wall
    815 The Captives' Wing|4 exact spot|place|-|near 816 817 818 819|as cell|floor -1
    816 The Reception Rooms|4 exact spot|manor|-|near 818 817 819 815|as quest|floor 0|ground wall
    817 The Staff Quarters|4 exact spot|manor|-|near 816 818 819 815|as beds|floor 1
    818 The Tea Chamber|4 exact spot|manor|-|near 816 817 819 815|as parlor|floor 0
    819 The Walled Garden|4 exact spot|manor|-|near 816 818 817 815|as garden|floor 0|ground wall
   419 Imperial Residence|4 exact spot|manor|house|near 416 415 420 417 411 414 413 412
    833 The Balcony|4 exact spot|castle|-|near 834 835|as blank|floor 1
    834 The Emperor's Office|4 exact spot|manor|-|near 833 835|as office|floor 1
    835 The Private Apartments|4 exact spot|castle|-|near 834 833|as bed|floor 1
   417 The Five Star Bastions|4 exact spot|castle|wild|near 416 420 419 415 418 411 414 413 412|ground woods
    829 The First Bastion|4 exact spot|castle|-|near 831se 832sw 830ne 828nw
    831 The Second Bastion|4 exact spot|castle|-|near 829s 832sw 830ne 828nw
    832 The Third Bastion|4 exact spot|castle|-|near 829s 831se 830ne 828nw
    830 The Fourth Bastion|4 exact spot|castle|-|near 829s 831se 832sw 828nw
    828 The Fifth Bastion|4 exact spot|castle|-|near 829s 831se 832sw 830ne 420n
   418 The Flour Mill|4 exact spot|farm|-|near 420 417 415 416 411 414 413 412
   411 The Imperial Avenue|4 exact spot|market|-|near 415 416 417 418 419 420 414 413 412|ground wall
   412 The Imperial Garrison|4 exact spot|castle|village|near 415 416 417 418 419 420 411 414 413|ground wall
    812 The Armoury|4 exact spot|shop|-|near 813 814|as store
    813 The Muster Yard|4 exact spot|camp|-|near 812 814
    814 The Officers' Hall|4 exact spot|manor|-|near 813 812|as mansion|ground wall
   413 The Lower City|4 exact spot|farm|-|near 415 416 417 418 419 420 411 414 412|ground river wall
   414 The Market Ward|4 exact spot|market|-|near 415 416 417 418 419 420 411 413 412|ground river
   420 The Reservoir|4 exact spot|castle|-|near 419 417 415 416 418 828nw 411 414 413 412|ground wall
  111 Mezoreia|3 location|city|village|near 97 85s 100nw 107ne 115|ground town2 hill
   421 The Hanging Town|4 exact spot|city|-|near 422 423
   422 The Rider Terraces|4 exact spot|camp|-|near 423 421|as yard
   423 The Riders' Hall|4 exact spot|manor|-|near 422 421|as hall|ground wall
  112 Missanga Mill|3 location|village|village|near 100 85 177 159|ground river hill
   424 The Back Road|4 exact spot|road|-|near 425 426 177
   425 The Great Watermill|4 exact spot|farm|-|near 426 424|as mill|ground river
   426 The Toll Post|4 exact spot|road|-|near 425 424
  113 Mole People Settlements|3 location|village|under|near 29|floor -1
   428 The Hidden Doors|4 exact spot|cave|-|near 429 427|as mouth
   429 The Under-Market|4 exact spot|village|-|near 428 427|as homes
   427 The Deep Halls|4 exact spot|castle|-|near 428 429|as seat|ground wall
  114 Mount Gildray|3 location|mountain|-|near 98w 110s
  115 Mount Palzoa|3 location|mountain|land|near 111 97 107ne 91n|ground hill
   430 The Dragon's Nest|4 exact spot|mountain|-|at 509 793 1 deep
  116 Mozotto|3 location|village|village|near 58n 20nw 83w 102se 106sw 355|ground town wall
   431 The Back-Room Market|4 exact spot|market|-|near 432 433n
   432 The Border Post|4 exact spot|road|-|near 433n 431|ground wall
   433 The Valley Road|4 exact spot|road|-|near 432 431 58
  117 Multi-Arm Tribe Warrior Villages|3 location|village|village|near 97 107|ground hill|at 500 732 1
   434 The Eight-Arms Stone|4 exact spot|place|-|near 435 436
   435 The Great Forge|4 exact spot|shop|-|near 436 434
   436 The Training Grounds|4 exact spot|camp|-|near 435 434
  118 The Pendelton Domain|3 location|manor|-|near 122 91nw 110e 108se|ground river wall
  119 Southern Riverlands|3 region|river|-|near 110 101 108 92|ground river
  120 Teharlan|3 location|castle|estate|near 110 96 87 104e|ground wall|at 940 590 1
   437 The Hall of Flames|4 exact spot|manor|-|near 438 440 439|as hall
   438 The House Archive|4 exact spot|manor|-|near 437 440|as wing
   439 Morf Manor|4 exact spot|manor|house|near 437|as mansion
    836 Isaac Morf's Study|4 exact spot|place|-|near 837 838|as study|floor 1
    837 The Sealed Gate|4 exact spot|manor|-|near 838 836|as hall|floor 0
    838 The Shrouded Halls|4 exact spot|manor|-|near 837 836|as blank|floor 0
   440 The Training Courts|4 exact spot|camp|-|near 437 438|ground wall
  121 The Village of Numbers|3 location|village|village|near 122n 108s|ground woods hill|at 745 739 1
   441 The Breaking Rooms|4 exact spot|cave|-|near 443 442|as pit
   442 The Chieftain's House|4 exact spot|village|-|near 441 443
   443 The Poison Garden|4 exact spot|forest|-|near 441 442|ground wall
  122 Western Plains|3 region|place|-|near 97 110 118 107 86 85 108 91 123 121s|ground river
  123 The White Tiger's Seal|3 location|place|-|near 122 84|at 732 776 1
  124 An Imperial Field Camp|4 site|farm|-|level anywhere in the Empire|ground snow sand|any
  125 A Hidden Wolf Village|4 site|village|-|level hidden, anywhere in the Empire|ground hill|any
 11 Magrizza|2 nation|ruin|-|near 25
 1 The Authority Workshop|4 exact spot|shop|-|near 6|level Metaphysical Layer
 2 Castle of Dreams|4 exact spot|place|wild|near 339|level Metaphysical Layer|ground hill
  13 The Starfield Void|4 exact spot|lake|-|near 14|as pool|ground hill
  14 The Tea Party Hill|4 exact spot|forest|-|near 13|as garden|ground hill
 3 Corridor of Memories|4 exact spot|place|-|near 609|level Metaphysical Layer
 4 Kugelschreiber Castle|3 location|castle|house|near 246 313|level Metaphysical Layer|later
  15 Echidna's Laboratory & Records Room|4 exact spot|place|-|near 18 17 16|as work|floor 1|later
  16 The Grand Doors & Entry Hall|4 exact spot|castle|-|near 17 18 15|as hall|floor 0|ground wall
  17 The Parlor|4 exact spot|castle|-|near 16 18 15|as parlor|floor 0
  18 The Witch's Library|4 exact spot|castle|-|near 17 15 313 16|as archive|floor 0
 5 The Mirror Prison|4 exact spot|prison|-|level Metaphysical Layer|later
 6 Sanctuary of Od Lagna|4 exact spot|place|-|near 1|level Metaphysical Layer
 7 The Shadow Garden|4 exact spot|place|-|level Metaphysical Layer`;
