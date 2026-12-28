
// The standard map of this world: its places, see 082-standard.js. New places come in with tools/make-standard.mjs; the rest is corrected by hand.
const STANDARD_COTE = `first 237
0 The ANHS Program|1 program|school|town|aka Advanced Nurturing High School; ANHS|floor -1
 2 The ANHS Campus|2 venue|school|town|aka Advanced Nurturing High School Campus|floor 1
  9 The School Complex|3 zone|school|town|floor 0|with 117 126 122 123 127
   56 The Main School Building|4 site|school|house|floor 1
    116 The Corridors & Locker Banks|5 spot|school|-|floor 0
    117 A Classroom|5 spot|place|-|any
    118 The First-Year Classroom Wing|5 spot|school|house|level Second Floor|floor 2|with 117
     193 The Delta Classroom|5 spot|school|-
     194 The Bravo Classroom|5 spot|school|-
     195 The Charlie Classroom|5 spot|school|-
     196 The Alpha Classroom|5 spot|school|-
    119 The Upper-Year Classroom Wings|5 spot|school|house|level Third & Fourth Floors|floor 2|with 120 121
    122 The Student Council Room|5 spot|school|-|level Third Floor|floor 3
    123 The Staff Room & Guidance Room|5 spot|room|-|near 133 134|level First Floor|floor 1
    124 The Infirmary|5 spot|heal|-|level Ground Floor|floor 0
    125 The Specialist Rooms|5 spot|school|house|level Fourth Floor|floor 4
     197 The Science Laboratories|5 spot|room|-|near 200 203 198 201 199 202
     198 The Computer & AV Rooms|5 spot|room|-|near 200 203 201 199 197 202
     199 The Music Room|5 spot|room|-|near 200 203 198 201 197 202
     200 The Art Room|5 spot|room|-|near 203 198 201 199 197 202
     201 The Home Economics Kitchen|5 spot|room|-|near 200 203 198 199 197 202
     202 The Tea Ceremony Room|5 spot|room|-|near 200 203 198 201 199 197
     203 The Calligraphy Room|5 spot|room|-|near 200 198 201 199 197 202
    126 The Cafeteria|5 spot|inn|-|level Ground Floor|floor 0|with 128
    127 The Rooftop|5 spot|tower|-|floor 1
    128 The School Servery|5 spot|inn|-|level Ground Floor|floor 0
    129 The Reception & Administrative Offices|5 spot|room|-|level Ground Floor|floor 0
    130 The Occult Club Room|5 spot|room|-|level Basement|floor -1
    131 The Photography Darkroom|5 spot|room|-|level Basement|floor -1
    132 The Security Office|5 spot|prison|-|level Ground Floor|floor 0
    133 The Chairman's Office|5 spot|manor|-|near 134 123|level First Floor|floor 1
    134 The Guest Reception Room|5 spot|manor|-|near 133 123|level First Floor|floor 1
    120 The Second-Year Classrooms|5 spot|school|-|level Third Floor|floor 3
    121 The Third-Year Classrooms|5 spot|school|-|level Fourth Floor|floor 4
   57 The Courtyards & Roof Gardens|4 site|forest|-
   58 The Library|4 site|school|house|floor 0|ground modern
    135 The Central Reading Floor|5 spot|place|-|as reading|floor 0
    136 The Study Carrels|5 spot|place|-|as stacks|floor 1
   59 The Special Building|4 site|school|house|ground modern
    137 The Glazed Stairwell|5 spot|place|-|near 138 139 140|as stair|floor 0
    138 The Ground-Floor Rooms|5 spot|place|-|near 137 139 140|as class|floor 0
    139 The Second-Floor Landing|5 spot|place|-|near 137 138 140|as lounge|floor 2
    140 The Third-Floor Rooms|5 spot|place|-|near 137 138 139|as class|floor 3
   60 The Special Annex|4 site|school|house|ground modern
    141 The Connecting Corridor|5 spot|place|-|near 143 144 142|as cor|floor 0
    142 The Science Classroom|5 spot|place|-|near 143 141 144|as lab|floor 0
    143 The Annex Staff Room|5 spot|place|-|near 141 144 142|as desks|floor 0
    144 The End Stairwell|5 spot|place|-|near 143 141 142|as steps|floor 0
   61 The Auditorium|4 site|arena|-|floor 0
  10 The Residential Zone|3 zone|city|town|floor 0|with 145 147
   62 Dormitory Building 1|4 site|city|house|floor 0|ground modern|with 66
    147 The Lobby & Front Desk|5 spot|tower|-|as lobby|floor 0|also 148 149 150
    151 A Residential Corridor|5 spot|place|-|as cor|floor 4|also 152 153 154
    145 Room 401|5 spot|place|-|as flat|floor 4
    146 Room 1201|5 spot|place|-|as flat|floor 12|ground wall
   63 Dormitory Building 2|4 site|city|house|floor 0|ground modern|also 64 65|with 66
    148 The Lobby & Front Desk|5 spot|tower|-|as lobby|floor 0|also 147 149 150
    152 A Residential Corridor|5 spot|place|-|as cor|floor 2|also 151 153 154
   64 Dormitory Building 3|4 site|city|house|floor 0|ground modern|also 63 65|with 66
    149 The Lobby & Front Desk|5 spot|tower|-|as lobby|floor 0|also 147 148 150
    153 A Residential Corridor|5 spot|place|-|as cor|floor 2|also 151 152 154
   65 Dormitory Building 4|4 site|city|house|floor 0|ground modern|also 63 64|with 66
    150 The Lobby & Front Desk|5 spot|tower|-|as lobby|floor 0|also 147 148 149
    154 A Residential Corridor|5 spot|place|-|as cor|floor 2|also 151 152 153
   66 A Student Room|4 site|room|-|as flat|floor 2|any
   67 The Dormitory Grounds|4 site|forest|-
   68 The Staff Apartments|4 site|city|house|ground modern
    155 A Staff Flat|5 spot|place|-|as flat|floor 1|any
   69 The Utility Blocks|4 site|tower|-
    156 The Pump House & Water Tanks|5 spot|tower|-|near 157|floor 1
    157 The Substation & Generator Hall|5 spot|tower|-|near 156
  11 Keyaki Mall|3 zone|market|town|floor 0|with 160 158 161 163 164 165 159 162
   70 The Avenue & Central Plaza|4 site|market|-
    158 McDonald's|4 site|inn|-
    159 The Supermarket|4 site|market|-
    160 Pallet|4 site|inn|-|floor 1
    161 Sivcamera|4 site|shop|-
    162 A Shopfront|4 site|market|-|any
    163 The Bookstore|5 spot|shop|-|near 165 164|floor 1
    164 The Cinema|5 spot|arena|-|near 165 163
    165 The Arcade|5 spot|arena|-|near 163 164
   71 Starbucks|4 site|inn|-|level The Balcony Level
   72 IKEA Keyaki|4 site|shop|-|level The Northern Block|floor 1
   73 The Karaoke & Disco Rooms|4 site|inn|house|ground modern
    166 A Karaoke Room|5 spot|place|-|as karaoke|floor 0|any
   74 The Interior Galleries|4 site|market|-
    167 Fairy Mart 7|5 spot|shop|-
    168 Game Mate|5 spot|shop|-
   75 The Mall Security Kiosk|5 spot|prison|-
   76 The Service Alley|4 site|road|-
  12 The Athletic Grounds|3 zone|arena|town
   77 The Gymnasium|4 site|arena|house|floor 0|ground modern
    169 The Main Floor|5 spot|place|-|near 172 173 171 170|as court|floor 0
    170 The Stage|5 spot|place|-|near 172 173 169 171|as stage|floor 0
    171 The Mezzanine Gallery|5 spot|place|-|near 172 173 169 170|as seats|floor 1
    172 The Changing Rooms|5 spot|place|-|near 173 169 171 170|as lockers|floor 0
    173 The Equipment Store|5 spot|shop|-|near 172 169 171 170|as stock|floor 0
   78 The Indoor Pool|4 site|lake|house|ground modern
    174 The Pool Hall|5 spot|place|-|near 176 177 175|as pool|floor 0
    175 The Upper Seating|5 spot|place|-|near 176 177 174|as seats|floor 1
    176 The Changing Rooms|5 spot|place|-|near 177 174 175|as lockers|floor 0
    177 The Plant Corridor|5 spot|place|-|near 176 174 175|as plant|floor 0
   79 The Leisure Pool|4 site|lake|-
   80 The Fields & Track|4 site|arena|-|near 83 82
   81 The Club Building|4 site|school|house|ground modern
    178 A Club Room|5 spot|place|-|as club|floor 0|any
    179 The Chess Club Room|5 spot|place|-|as club|floor 0
    180 The Gaming Club Room|5 spot|school|-|as comp|floor 1
    181 The Board Games & Tabletop Club Room|5 spot|place|-|as club|floor 0
    182 The Debate Club Room|5 spot|place|-|as meet|floor 0
    183 The Newspaper Club Room|5 spot|place|-|as comp|floor 0
    184 The Manga & Illustration Club Room|5 spot|place|-|as art|floor 1
    185 The Table Tennis Club Room|5 spot|place|-|as tennis|floor 0
    187 The Cheerleading Practice Room|5 spot|place|-|as dance|floor 1
    186 The Aquarium & Fishkeeping Club Room|5 spot|place|-|as fish|floor 1
    188 The Dance Studio|5 spot|place|-|as dance|floor 1
   82 The Tennis Courts|4 site|arena|-|near 83 80
   83 The Archery Range|4 site|arena|-|near 80 82
  13 The Public Spheres|3 zone|shop|-
   84 The Park|4 site|forest|-
   85 The Boulevard|4 site|road|-
   205 The Supermarket|4|market|-|listed|id anhs program > anhs campus > public spheres > stub supermarket
  14 The Surveillance Grid|3 system overlay|school|-|floor 1
  15 The Perimeter & Gate|3 zone|road|-
   86 The Arrival Shuttle|4 site|road|-
   87 The Causeway|4 route|road|-|near 0
   88 The Goods Depot|4 site|shop|-|ground sea-1
 3 The Chartered Ship|2 venue|port|town
  16 The Cabin Decks|3 zone|inn|-
   89 A Shared Cabin|4 site|place|-|any
  17 The Promenade|3 zone|port|-
  18 The Sun & Sports Decks|3 zone|arena|-
  19 The Entertainment Deck|3 zone|inn|-
  20 The Theatre|3 zone|arena|-
  21 The Shopping Arcade|3 zone|market|-
  22 The Dining Deck|3 zone|inn|-
  23 The Upper Deck|3 zone|inn|-
  24 The Engine Room & Service Spaces|3 zone|mine|-
  25 The Bridge & Crew Decks|3 zone|port|-
 4 The Exam Islands|2 venue|island|town|ground river hill
  26 The Landing Beach & Starting Camp|3 zone|camp|-
  27 The Interior Forest|3 zone|forest|-
   90 A Task Site|4 site|school|-|ground river|any
  28 The Highlands & Caves|3 zone|mountain|-|ground hill
  30 The River & The Waterfall|3 zone|river|-|ground river hill
  29 The Cave|3 zone|cave|-|ground river hill
  31 The Far Coast|3 zone|ruin|-
  32 The Islets & The Lagoon|3 zone|lake|-|ground sea180
 5 The Mountain Camp|2 venue|mountain|town|ground snow
  33 The Main Lodge|3 zone|manor|house|ground snow woods
   92 The Sleeping Rooms|4 spot|place|-|near 94 91|as tatami|floor 1|ground snow|also 93
   94 The Study Rooms|4 spot|camp|-|near 92 91|as class|floor 0|also 95
   91 The Dining Hall|4 spot|inn|-|near 92 94|as dining|floor 0
  34 The Second Lodge|3 zone|manor|house|ground snow woods
   93 The Sleeping Rooms|4 spot|place|-|near 95 91|as tatami|floor 1|ground snow|also 92
   95 The Study Rooms|4 spot|camp|-|near 93 91|as class|floor 0|also 94
  35 The Dojo|3 zone|arena|-
  36 The Baths|3 zone|lake|-|ground snow
  37 The Grounds & The Mountain|3 zone|mountain|-|ground snow
 6 The Hokkaido Trip|2 venue|mountain|town|ground hill
  38 The Ski Resort|3 zone|mountain|town|ground snow
   96 The Beginner Slopes|4 spot|mountain|-|near 98 99 100|ground hill snow
   97 The Advanced Runs|4 spot|mountain|-|near 98|ground snow
   98 The Chairlift|4 spot|road|-|near 96 97 99|ground hill
   99 The Hire Counter|4 spot|shop|-|near 100 96 98
   100 The Food Hall|4 spot|inn|-|near 99 96|ground snow
  39 The Ryokan|3 zone|inn|house|ground snow woods
   101 The Guest Rooms|4 spot|inn|-|near 102 103 104|as tatami|floor 0|ground wall snow
   102 The Onsen|4 spot|lake|-|near 101 104|as onsen|floor 0|ground wall snow
   103 The Banquet Hall|4 spot|inn|-|near 101 104|as banquet|floor 0
   104 The Garden|4 spot|forest|-|near 101 102 103|as garden|floor 0|ground snow
  40 Sapporo|3 zone|city|town|ground snow
   105 Odori Park|4 site|forest|-|near 109 107 106|ground snow
   106 Susukino|4 district|city|-|near 105 109 108
    189 The Ramen Alley|5 spot|slum|-|near 108
   107 The Clock Tower|4 site|tower|-|near 105|floor 0
   108 Nijo Market|4 site|market|-|near 106 189|ground river
   109 The Underground Arcade|4 site|market|-|near 105 106|floor -1
  41 The Transit|3 zone|place|-
 7 Tokyo|2 city|city|town|level The Mainland|ground canals river
  42 Chiyoda|3 ward|city|town|near 43 45 47
   206 Akihabara|4|city|-|listed|id anhs program > tokyo > chiyoda > stub akihabara
   207 The Imperial Palace|4|castle|-|listed|id anhs program > tokyo > chiyoda > stub imperial palace
   208 Kasumigaseki|4|city|-|listed|id anhs program > tokyo > chiyoda > stub kasumigaseki
   209 Marunouchi|4|city|-|listed|id anhs program > tokyo > chiyoda > stub marunouchi
   210 Tokyo Station|4|road|-|listed|id anhs program > tokyo > chiyoda > stub tokyo station
  43 Chuo|3 ward|city|town|near 42 44 45|ground canals river
   211 Ginza|4|city|-|listed|id anhs program > tokyo > chuo > stub ginza
   212 Harumi|4|city|-|listed|id anhs program > tokyo > chuo > stub harumi
   213 Nihonbashi|4|city|-|listed|id anhs program > tokyo > chuo > stub nihonbashi
   214 Tsukiji Outer Market|4|market|-|listed|id anhs program > tokyo > chuo > stub tsukiji outer market
   215 Tsukishima|4|city|-|listed|id anhs program > tokyo > chuo > stub tsukishima
  44 Koto|3 ward|city|town|near 43 45|ground canals river
   216 Ariake|4|city|-|listed|id anhs program > tokyo > koto > stub ariake
   217 Kiba|4|city|-|listed|id anhs program > tokyo > koto > stub kiba
   218 Monzen-Nakacho|4|temple|-|listed|id anhs program > tokyo > koto > stub monzen nakacho
   219 Shin-Kiba|4|city|-|listed|id anhs program > tokyo > koto > stub shin kiba
   220 Toyosu|4|city|-|listed|id anhs program > tokyo > koto > stub toyosu
  45 Minato|3 ward|city|town|near 42 43 44 46 47|ground sea-1 canals
   110 The Causeway Interchange|4 site|road|-|near 111 112 87|ground canals
   221 Odaiba|4|city|-|listed|id anhs program > tokyo > minato > stub odaiba
   222 Roppongi|4|city|-|listed|id anhs program > tokyo > minato > stub roppongi
   111 Shibaura|4 district|port|-|near 112 110|ground sea-1 canals
   112 Shinagawa Station|4 site|road|house|near 111 110|ground modern
    190 The Central Passage|5 spot|place|-|near 191 192|as cor|floor 1
    191 The Konan Exit|5 spot|island|-|near 190 192|as lobby|floor 1|ground canals river
    192 The Platforms|5 spot|place|-|near 190 191|as platform|floor 0
    236 The Takanawa Exit|5|road|-|as lobby|floor 1|listed|id anhs program > tokyo > minato > shinagawa station > stub takanawa exit
   223 Tokyo Tower|4|tower|-|listed|id anhs program > tokyo > minato > stub tokyo tower
  204 Ota|3|place|-|listed|id anhs program > tokyo > stub ota
  46 Shibuya|3 ward|city|town|near 45 47
   224 Harajuku|4|city|-|listed|id anhs program > tokyo > shibuya > stub harajuku
   225 Meiji Jingu|4|temple|-|listed|id anhs program > tokyo > shibuya > stub meiji jingu
   226 Shibuya Crossing|4|city|-|listed|id anhs program > tokyo > shibuya > stub shibuya crossing
   227 Shibuya Station|4|road|-|listed|id anhs program > tokyo > shibuya > stub shibuya station
   228 Yoyogi Park|4|forest|-|listed|id anhs program > tokyo > shibuya > stub yoyogi park
  47 Shinjuku|3 ward|city|town|near 42 45 46
   229 Golden Gai|4|inn|-|listed|id anhs program > tokyo > shinjuku > stub golden gai
   230 Kabukicho|4|inn|-|listed|id anhs program > tokyo > shinjuku > stub kabukicho
   231 Nishi-Shinjuku|4|city|-|listed|id anhs program > tokyo > shinjuku > stub nishi shinjuku
   232 Shinjuku Gyoen|4|forest|-|listed|id anhs program > tokyo > shinjuku > stub shinjuku gyoen
   233 Shinjuku Station|4|road|-|listed|id anhs program > tokyo > shinjuku > stub shinjuku station
  48 A Koban|4 site|road|-|any
  49 A Convenience Store|4 site|shop|-|any
  50 A Drugstore|4 site|road|-|any
  51 A Home Centre|4 site|shop|-|any
  52 A Bicycle Shop|4 site|shop|-|any
  53 A Fire Station|4 site|market|-|any
  54 An Apartment|4 site|city|-|level an apartment block|any
  55 A General Hospital|4 site|heal|house|ground modern|any
   234 The Basement|5|place|-|as plant|floor -1|listed|id anhs program > tokyo > a general hospital > stub basement
   113 The Dispensary|5 spot|heal|-|near 114 115|as drugs|floor 0|any
   114 The Emergency Department|5 spot|heal|-|near 113 115|as ward|floor 0|any
   115 The Inpatient Wards|5 spot|heal|-|near 113 114|as ward|floor 3|any
   235 The Outpatient Hall|5|place|-|as lobby|floor 0|listed|id anhs program > tokyo > a general hospital > stub outpatient hall
1 The White Room|1 facility|manor|house|ground modern snow
 8 The White Room Interior|2 facility interior|manor|-|as white|floor 0`;
