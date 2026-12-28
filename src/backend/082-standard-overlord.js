
// The standard map of this world: its places, see 082-standard.js. New places come in with tools/make-standard.mjs; the rest is corrected by hand.
const STANDARD_OVERLORD = `first 1042
0 The New World|1 the world|nation|land|aka New World
 23 Abelion Hills|2 macro-region|nation|land|near 21 20 102 116 105|aka Abelion|ground hill
  134 The Dark Dwarf Trade-Hole|3 location|market|-|near 135 131
  129 Demiurge's Ranch|3 location|farm|camp|ground hill|later always
   534 Demiurge's Tent|4 exact spot|camp|-|near 533|as camp|later always
   533 The Ranch Encampment|4 exact spot|camp|-|near 534 535|as camp|later always
   535 The Sheep Pens|4 exact spot|camp|-|near 533|as yard|later always
  130 The Glider's Crag|3 location|mountain|-
  132 The Grand King's Camp|3 location|camp|-|near 133
  135 The Hill-Dwarf Ruins|3 location|ruin|-|near 134
  131 The Sinkhole Country|3 location|cave|-|near 134|floor -1
  133 The Zern Warrens|3 location|cave|-|near 132|floor -1|ground wall
 36 Argland Council State|2 nation|nation|land|near 37 30 20 102 159 82 88 409 172 171 156|aka Argland; Council State of Argland; Argland Council Alliance
  168 The Council Seat|3 location|capital|town|near 170 169 585
   581 The Argland Council Hall|4 exact spot|castle|house|near 582 583|as castle
    914 The Dragon Gallery|4 exact spot|place|-|near 915 916|as hall|floor 1
    915 The Petitioners' Floor|4 exact spot|place|-|near 914|as throne|floor 0
    916 The Treaty Vault|4 exact spot|place|-|near 914|as archive|floor -1
   582 The Dragonway|4 exact spot|road|-|near 581 583 584|as yard|ground river
   583 The Envoys' Quarter|4 exact spot|place|-|near 581 582|as quad|ground wall
   584 The Many-Peoples Market|4 exact spot|market|-|near 582|as market
  170 The Council Ways|3 location|road|-|near 168 169 17 585
  169 Vharodin|3 location|city|village|near 168 170 30|ground town2 sea90
   585 The Common Ground|4 location|market|-|near 586 168 170|as market
   587 The Lakeside Wharves|4 exact spot|port|-|near 586|as pier|ground sea90
   586 The Vharodin Customs House|4 exact spot|manor|-|near 585 587|as hall
 35 Azerlisia Mountains|2 macro-region|nation|land|near 37 2 91 173 172 171|aka Azerlisia; Azerlisia Mountain Range
  159 Dwarf Kingdom|2 nation|nation|land|near 160 165 162 161 166 24 36 91|aka Dwarven Kingdom
   577 The Deep Roads|3 location|mountain|-|near 574 573 575 576 903 911
   574 Feo Berkana|3 location|capital|under|near 577 573 911 162 160 161
    907 The Berkana Bathhouse|4 exact spot|lake|-|near 904|as water
    905 The Clan Lord's Hall|4 exact spot|manor|-|near 904 906|as hall
    903 The Molten Gate|4 exact spot|cave|-|near 906 577 161|as mouth|ground river
    904 The Royal Palace of Feo Berkana|4 exact spot|castle|-|near 907 905|as seat
    906 The Ruins District|4 exact spot|village|-|near 905 903|as homes
   573 Feo Jera|3 location|capital|under|near 577 574 575 576
    897 The Black Gold Beard Pavilion|4 exact spot|village|-|near 896|as homes
    902 The Earth Temple|4 exact spot|temple|-|near 1017|as altar
    901 The Empty Districts|4 exact spot|village|-|near 895|as homes
    894 The Feo Jera Garrison|4 exact spot|manor|-|near 893 895 1017|as hall
    892 The Feo Jera Treasury Vault|4 exact spot|shop|-|as gold
    891 Forge District|4 exact spot|shop|under|as forge
     1023 The Armor Complex|4 exact spot|shop|-|near 1028 1022|as stores
     1027 The Forgemaster's Workshop|4 exact spot|shop|-|near 1026 898|as forge
     1024 The Gem-Cutting Workshops|4 exact spot|shop|-|near 1026|as gold
     1026 The Master Smiths' Forges|4 exact spot|shop|-|near 1027 1024 1025|as forge
     1025 The Runesmith Workshops|4 exact spot|temple|-|near 1026 900|as altar
     1028 The Stock Halls|4 exact spot|shop|-|near 1023 1022|as stores
     1022 The Weapons Complex|4 exact spot|shop|-|near 1023 1028|as stores
    900 Gondo's Atelier|4 exact spot|shop|-|near 896 1025|as forge
    890 Great Hall & Council Chambers|4 exact spot|manor|house|as seat|ground deep
     1021 The Council Library|4 exact spot|place|-|near 1020|as archive|floor 0
     1018 The Council Waiting Rooms|4 exact spot|place|-|near 1017|as parlor|floor 0
     1015 The Dwarven Great Hall|4 exact spot|place|-|near 1016 1017|as dining|floor 0
     1020 The Dwarven Records Repository|4 exact spot|place|-|near 1021 1019|as archive|floor 0
     1016 The Memorial Walls|4 exact spot|place|-|near 1015|as altar|floor 0|ground wall
     1017 The Regency Council Chamber|4 exact spot|place|-|near 1018 1015 1019 902 894|as council|floor 0
     1019 The Regents' Offices|4 exact spot|place|-|near 1020 1017|as office|floor 0
    898 The Mining Base|4 exact spot|cave|-|near 899 896 1027|as pit
    893 The Rift Bridge Fortress|4 exact spot|cave|-|near 894 160|as mouth
    899 Sector 8821|4 exact spot|cave|-|near 898|as pit
    895 The Surface Fortress|4 exact spot|cave|-|near 901 894|as mouth
    896 The White Beer Pavilion|4 exact spot|village|-|near 897 900 898|as homes
   575 Feo Raidho|3 location|mine|under|near 577 573
    908 The Raidho Cave Maze|4 exact spot|cave|-|near 910|as mouth
    910 The Raidho Streets|4 exact spot|village|-|near 908 909|as homes
    909 The White Iron Workings|4 exact spot|cave|-|near 910|as pit
   576 Feo Teiwaz|3 location|ruin|under|near 577 573
    912 The Dragon-Broken Halls|4 exact spot|manor|-|near 911|as hall
    911 The Undercity|4 location|village|-|near 912 574 577|as homes
  160 The Great Rift|3 location|cave|wild|near 159 166 574 893|ground hill rift
   578 The Frost Lord's Hoard|4 exact spot|cave|-|as pit|ground hill
  163 Hejinmal's Library Nest|4 exact spot|cave|-|level Frost Dragon territories
  165 The Kingsroad Pass|3 location|road|-|near 159 166 6 5
  162 Land of Molten Magma|3 location|volcano|-|near 159 574
  161 The Maze of Death|3 location|cave|under|near 159 574 903
   579 The Blue Chamber|4 exact spot|temple|-|as altar
  167 Mt. Rappaslea|3 location|mountain|-
  166 The Rift Road|3 location|road|-|near 159 160 165
  164 The Sunken Vault of Avarice|3 location|cave|under|near 205|with 913
   580 The Avarice Hoard|4 exact spot|shop|-|as gold
    913 The Sealing Chamber|4 exact spot|place|-|near 157|as altar
 6 Baharuth Empire|2 nation|nation|land|near 40 26 46 38 3 5 21 18 165 71 200 199 651 198|aka Baharuth; Empire of Baharuth|ground river
  98 Arwintar|3 location|capital|town|near 100 42|aka Imperial Capital Arwintar
   441 Academy District|4 exact spot|school|-|near 447 446 439 802
    803 Imperial Magic Academy|4 exact spot|school|house|near 446 204
     1000 The Academy Lecture Halls|4 exact spot|school|-|near 1003 1005 1001|as class|floor 0
     1003 The Academy Library|4 exact spot|school|-|near 1000 1002 1004|as archive|floor 1
     1002 The Academy Research Laboratories|4 exact spot|school|-|near 1003 1001|as work|floor 1
     1005 The Examination Hall|4 exact spot|place|-|near 1000|as hall|floor 0
     1001 The Practice Halls|4 exact spot|place|-|near 1000 1002|as train|floor 0
     1004 The Student Dormitories|4 exact spot|school|-|near 1003|as beds|floor 1
   440 The Arwintar Northern Market|4 exact spot|market|-|near 443 434
   443 The Central Market|4 exact spot|market|-|near 440 445 444
   438 The Grand Arena|4 exact spot|arena|house|near 442 448 445
    797 The Arena Ring|4 exact spot|arena|-|near 799 798|as ring|floor 0
    799 The Combatants' Gate|4 exact spot|place|-|near 797 796|as gate|floor 0
    796 Under-Floor|4 exact spot|arena|-|near 799|as cell|floor -1
    798 The VIP Rooms|4 exact spot|place|-|near 797 448|as box|floor 0
   447 The Imperial Art Museum|4 exact spot|city|-|near 441
   442 Imperial Knights' District|4 exact spot|place|-|near 438 439
   446 The Imperial Ministry of Magic|4 exact spot|school|-|near 441 803
   439 The Imperial Palace of Arwintar|4 exact spot|castle|house|near 441 442 444
    801 The Emperor's Office|4 exact spot|place|-|near 800|as office|floor 1
    800 The Imperial Throne Room|4 exact spot|place|-|near 801 802|as throne|floor 0|ground wall
    802 The Palace Courtyard|4 exact spot|castle|-|near 800 441|as garden|floor 0
   448 Osk's Mansion|4 exact spot|manor|-|near 438 798
   445 The Singing Apple Pavilion|4 exact spot|inn|-|near 443 438
   444 Temple of the Four Great Gods|4 exact spot|temple|-|near 443 439
  101 The Foundry Road|3 location|road|-|near 95 96 428|ground river
  95 Ganzarag|3 location|mine|town|near 101 100|ground town2 river
   430 The Artisans' Guildhall|4 exact spot|shop|-|near 428 429|as hall
   428 The Foundry District|4 location|city|-|near 430 429 431 101 96|as forge
   429 The River Wharves|4 exact spot|river|-|near 430 428 431|as market|ground river
   431 The Workers' Rows|4 exact spot|river|-|near 428 429|as quad|ground river
  99 Imperial Castrum|3 location|castle|estate|near 97 437 3|level Western Marches|ground hill wall
   457 The Castrum Chapel|4 exact spot|temple|-|near 459|as church
   459 The Castrum Hospital|4 exact spot|manor|-|near 457 454 450|as wing
   455 The Castrum Stables|4 exact spot|farm|-|near 461 456|as farm
   461 The Castrum Walls|4 exact spot|road|-|near 455 451|as gate|ground hill
   456 The Castrum Workshops|4 exact spot|shop|-|near 455 450|as forge
   458 The Detention Cells|4 exact spot|cave|-|near 453|as pit
   451 The Headquarters War Room|4 exact spot|castle|-|near 461 453 460 449 452|as castle
   453 The Intelligence Wing|4 exact spot|manor|-|near 458 451|as wing
   454 The Magic Casters' Quarters|4 exact spot|tower|-|near 459 460|as tower
   460 The Officers' Library|4 exact spot|manor|-|near 451 454|as wing
   449 The Officers' Mess|4 exact spot|inn|-|near 451 450|as inn
   452 The Resident Commander's Office|4 exact spot|manor|-|near 451|as mansion
   450 The Soldiers' Mess|4 exact spot|manor|-|near 459 456 449|as hall
  100 The Imperial Trunk Road|3 location|road|-|near 98 95 97 8 3 74
  97 Katzeguard|3 location|city|village|near 99 100 3|level Western Marches|ground town wall
   437 The Marchers' Wall|4 exact spot|road|-|near 435 99|as gate
   435 The Staging Yards|4 exact spot|camp|-|near 437 436|as yard
   436 The Sutlers' Market|4 exact spot|market|-|near 435|as market
  96 Verell Landing|3 location|port|village|near 101 428|ground town2 sea90 river
   433 The Customs House|4 exact spot|manor|-|near 432|as hall
   434 The Foreign Factors' Row|4 exact spot|city|-|near 432 440|as row
   432 The Verell Quays|4 exact spot|port|-|near 433 434|as pier|ground sea-1 river
 40 Beastman Commonwealth|2 nation|nation|land|near 6 42
  190 The Golem Foundry|3 location|mine|village|ground hill
   623 The Colossus Stalls|4 exact spot|mountain|-|near 624 625|as crag
   624 The Construct Yards|4 exact spot|camp|-|near 623|as yard
   625 The Ritual Forges|4 exact spot|shop|-|near 623|as forge
 27 Beastman Country|2 nation|nation|land|near 26 41 43 31 138 539 542 140|aka Beastman Nation
  141 The Harvest-City|3 location|city|village|near 143 142|ground town wall
   548 The Chieftains' Ring|4 exact spot|place|-|near 547 549|as stone
   547 The Harvest Pens|4 location|farm|-|near 548 142 26|as farm
   549 The Warband Yards|4 exact spot|camp|-|near 548 142|as yard
  143 The Silent City|3 location|ruin|-|near 141 142
  142 The Warpaths|3 location|road|-|near 141 143 547 549 26 140
 32 Broder Lake|2 macro-region|lake|-|near 26 22 20|level South-Central
 39 Centaur Plains|2 macro-region|nation|land|near 38
  189 The Herd-Court|3 location|camp|camp
   620 The Banner-Lodge|4 exact spot|camp|-|near 621 622|as camp
   621 The Oath Ground|4 exact spot|place|-|near 620|as stone
   622 The Outer Camps|4 exact spot|camp|-|near 620|as camp
 24 Dark-Dwarf Country|2 macro-region|nation|land|near 7 20 159 127|level Central Hills|ground hill
  136 The Gloamway|3 location|cave|-|level beneath the central hills|floor -1|ground hill
 7 Demi-Human Tribes|2 macro-region|nation|land|near 24 5 20 127 66 205|level Central Frontier|ground hill
  102 The Orc Settlements|3 location|camp|village|near 23 36 20|ground hill poor
   462 Stonetusk Stockade|4 exact spot|city|-|near 463|as row
   463 The War-Band Moot|4 exact spot|place|-|near 462|as stone
 47 Distant Sites|3 reference|place|-|near 206
 28 Dolor Desert|2 macro-region|nation|land|near 31|ground sand
  144 Great Kingdom of the Pabilsag|3 nation|nation|land|near 145|ground sand|way desert
   550 The Pabilsag Great Hive|3 location|capital|under|ground sand
    882 The Cistern Vaults|4 exact spot|lake|-|near 883 881|as water|ground sand
    883 The Deep Court|4 exact spot|castle|-|near 882 881|as seat
    881 The Sun Towers|4 exact spot|cave|-|near 882 883|as mouth|ground sand
  148 The Hunter's Tomb|3 location|ruin|-|ground sand
  147 The Salt Road|3 location|road|-|near 149 145 31 50|ground sand
  149 Shrine of the Clear Light Dragon|3 location|temple|-|near 147 554|ground sand
  145 Slutarn|3 location|city|village|near 144 147|ground town sand
   552 The Court of Standing Flame|4 exact spot|camp|-|near 551 553|as yard|ground sand
   551 The Glass Spires|4 exact spot|tower|-|near 552 553|as tower|ground sand
   553 The Tale Market|4 exact spot|market|-|near 552 551|as market|ground sand
  146 The Tornado Site|3 location|desert|wild|ground sand
   555 The Buried Capital|4 exact spot|ruin|-|near 556 554|as ruin|ground sand
   556 The Eye of the Tornado|4 exact spot|cave|-|near 555 554|as pit|ground sand
   554 The Watching Ground|4 exact spot|camp|-|near 555 556 149|as camp|ground sand
 26 Draconic Kingdom|2 nation|nation|land|near 6 27 32 46 20 43 547 142 198|aka Dragon Kingdom
  138 Ashfen|3 location|ruin|village|near 140 27|level Lost eastern frontier|ground town ruins wall
   540 The Ashfen Breach|4 exact spot|ruin|-|near 541 539|as ruin
   541 The Emptied Streets|4 exact spot|city|-|near 540 539|as row
   539 The Pens of Ashfen|4 exact spot|camp|-|near 540 541 27|as yard
  139 Draconic Royal Capital|3 location|capital|town|near 140|ground wall
   544 The Draconic Adventurer's Guild|4 exact spot|shop|-|near 543 546|as hall
   542 The Dragon Court|4 location|castle|house|near 546 27 140|as castle
    880 The Levy Chamber|4 exact spot|place|-|near 878|as office|floor 0
    879 The Prime Minister's Study|4 exact spot|place|-|near 878 546|as study|floor 1
    878 The Queen's Audience Room|4 exact spot|place|-|near 880 879|as throne|floor 0
   543 The Dragon Temple|4 exact spot|temple|-|near 544 545|as cathedral
   545 The Eastgate Camps|4 exact spot|place|-|near 543 140|as yard|ground wall
   546 The Tribute Counting-House|4 exact spot|place|-|near 544 542 879|as hall
  140 The Tribute Road|3 location|road|-|near 138 139 27 142 542 545
 46 The Eastern Marches|2 macro-region|nation|land|near 6 26 38
  200 The Eastern Trade Road|3 location|road|-|near 202 199 201 9 6 38 179 650 651 652
  202 The Long East Road|3 location|road|-|near 200 44 195 194 635 50 49
  199 The Unaligned Merchant Duchy|2 territory|nation|land|near 200 6 38|at 1186 626 8 ?
   650 Ashenfell|2 independent fiefdom|nation|land|near 652 651 38 201 200|way eastern frontier central
    934 The Ashenfell Home Farms|4 exact spot|city|-|near 935 1041
    933 Ashenfell Manor|3 location|manor|house|way edge
     1036 Eastern Gallery & Bedroom|4 exact spot|manor|-|as bed|floor 1
     1038 The Manor Dining Room|4 exact spot|manor|-|near 1037 1040|as dining|floor 0
     1041 The Manor Grounds|4 exact spot|manor|-|near 1037 934|as garden|floor 0
     1037 The Receiving Hall|4 exact spot|place|-|near 1038 1041 1039|as hall|floor 0
     1040 The Servants' Hall|4 exact spot|place|-|near 1038 1039|as kitchen|floor 0
     1035 The Solarium & Sealed Vault|4 exact spot|place|-|as archive|floor 1
     1039 The Steward's Office|4 exact spot|place|-|near 1037 1040|as office|floor 0
    935 The Border Stones|4 exact spot|place|-|near 934
    932 Calenhold|3 location|city|village|near 652|ground town2|way center
     1033 The Calenhold Counting-Houses|4 exact spot|city|-|near 1032 1034|as row
     1032 Calenhold Market Square|4 exact spot|market|-|near 1033|as market
     1034 The Merchant Townhouses|4 exact spot|manor|-|near 1033|as mansion
   652 The Duchy Roads|3 location|road|-|near 650 651 50 200 932
   651 Duskvend|3 location|city|village|near 650 652 6 38 201 200|ground town2
    937 The Caravan Yards|4 exact spot|camp|-|near 938 936|as yard|ground wall
    938 The Duskvend Exchange|4 exact spot|manor|-|near 937|as hall
    936 The Inn Quarter|4 exact spot|inn|-|near 937|as inn
  201 The Vampire Lord's Demesne|3 location|castle|estate|near 200 38 650 651|level beyond the settled duchy|ground woods
   653 The Quiet Manor|4 exact spot|manor|-|near 654|as mansion|ground wall
   654 The Tenant Village|4 exact spot|city|-|near 653|as row
  198 Wyvern Rider Tribes|2 macro-region|camp|land|near 6 26|way eastern frontier
   649 The Bonding Ground|4 exact spot|place|-|near 648
   648 The Eyrie Cliffs|4 exact spot|mountain|-|near 649
 22 Elf Country|2 nation|nation|land|near 32 20 103 108|aka Elf Kingdom; Elven Kingdom
  125 Crescent Lake|3 location|capital|village|near 128|ground woods sea90
   527 The Coin Market|4 exact spot|market|-|near 524|as market
   523 The Crescent Lake Royal Castle|4 exact spot|castle|house|as castle|ground round woods
    870 The Canopy Gardens|4 exact spot|place|-|near 861 867|as garden|floor 5
    856 The Castle Trunk|4 exact spot|castle|-|near 862 857 861 868|as stair|floor 0
    864 The Concubines' Wing|4 exact spot|place|-|near 862 865|as beds|floor 3
    858 The Court Apartments|4 exact spot|place|-|near 857 859|as guest|floor 2
    855 The Deepest Vaults|5 exact spot|castle|-|near 868|as vault|floor -2|ground wall
    860 The Diplomatic Chambers|4 exact spot|place|-|near 859|as parlor|floor 2
    862 The Elf King's Apartments|4 exact spot|place|-|near 856 864 865 863|as bed|floor 4
    857 The Elf King's Audience Hall|4 exact spot|place|-|near 856 858 859|as throne|floor 1
    859 The Elven Council Chamber|4 exact spot|place|-|near 858 860 857|as council|floor 1
    866 The Elven Guard Barracks|4 exact spot|castle|-|near 869 865|as beds|floor 0
    861 The Elven Royal Archive|4 exact spot|place|-|near 870 856|as archive|floor 1
    869 The Elven Royal Stables|4 exact spot|place|-|near 866 867|as store|floor 0
    868 The Elven Treasury|4 exact spot|place|-|near 856 855|as vault|floor -1
    865 The Royal Children's Quarters|4 exact spot|place|-|near 864 862 866|as beds|floor 3
    867 The Servants' Rows|4 exact spot|place|-|near 870 869|as beds|floor 0
    863 The Shut Rooms|4 exact spot|place|-|near 862|as blank|floor 4
   526 The Crescent Shore|4 exact spot|port|-|near 524 525|as pier
   524 The Endless Trees|4 exact spot|forest|-|near 527 526 525|as grove
   525 The Lake Meadow|4 exact spot|place|-|near 526 524|as glade
  127 Dark Elf Villages|3 location|village|land|near 128 7 24|level Southern Reaches
   529 Aju|3 location|village|village|near 530 532|ground woods
    871 The Aju Bridges|4 exact spot|road|-|near 872|as bridge
    872 The Ursus Bounds|4 exact spot|forest|-|near 871|as grove
   530 Dark Elf Village|3 location|village|village|near 529|ground woods
    874 The Chief Pharmacist's Tree|4 exact spot|forest|-|near 873 877|ground wall
    876 The Elders' Tree|4 exact spot|forest|-|near 873
    875 The Guest Tree|4 exact spot|forest|-|near 873
    873 The Hanging Plaza|4 exact spot|market|-|near 874 876 875
    877 The Scent Ring|4 exact spot|forest|-|near 874|as garden
  126 Forest of Death|3 location|forest|wild|near 128|ground woods
   528 The Pedestal Clearing|4 exact spot|place|-|as stone
  128 Great Forest of Evasha|3 location|forest|land|near 125 127 126
   531 The Earthen Road|4 exact spot|road|-|near 532
   532 Three Trees|4 exact spot|village|-|near 531 529
  124 Silmavelle|3 location|village|village|ground woods
   521 The Bowyers' Grove|4 exact spot|forest|-|near 522|as grove
   520 The Craft-Halls|4 exact spot|city|-|near 522|as row
   522 The Song-School|4 exact spot|manor|-|near 521 520|as hall
  123 Thornwatch|3 location|village|village|near 20|level Northern forest edge|ground woods
   519 The Healers' Hollow|4 exact spot|forest|-|near 517|as tree|ground wall
   517 The Living Rampart|4 exact spot|forest|-|near 519 518|as grove|ground wall
   518 The Swallowing Paths|4 exact spot|road|-|near 517|as path
 45 The Ember Court|2 independent draconic territory|nation|land|near 171|level Distant Volcanic Highlands|ground hill
  196 The Cinderhold|3 location|castle|house|ground waste
   643 The Ember Hoard|4 exact spot|mountain|-|as vault|floor -1|ground wall
   644 The Ember Terraces|4 exact spot|place|-|near 645|as beds|floor 1
   638 The Emberhall & Hot-Spring Court|4 exact spot|place|-|near 641|as throne|floor 0|ground snow
   639 The Forge Galleries|4 exact spot|shop|-|near 640|as smith|floor 0
   641 Isa's Chambers|4 exact spot|place|-|near 638 642|as bed|floor 2
   640 The Obsidian Gate|4 exact spot|place|-|near 639 642|as hall|floor 0
   642 The Roost Galleries|4 exact spot|place|-|near 641 640|as blank|floor 2
   645 The Rose Guest Room|4 exact spot|place|-|near 644|as guest|floor 1
  197 The Geothermal Valleys|3 location|village|village|ground hill
   646 Steamhollow|4 exact spot|village|village|near 647|as row
    929 The Channel Market|4 exact spot|market|-|as market
    930 The Fruit Terraces|4 exact spot|farm|-|as fields|ground snow
    931 The Mudwallows|4 exact spot|lake|-|as pool
   647 The Terrace Springs|4 exact spot|lake|-|near 646|as pool
 37 The Far Northern Reaches|2 macro-region|nation|land|near 36 35|ground wall snow
  174 The Frost Track|3 location|road|-|near 173
  173 The Frostfang Peaks|3 location|mountain|-|near 174 172 171 35|ground snow
  172 The Frostmarch Waystation|3 location|inn|village|near 173 171 36 35|ground snow
   591 The Frostmarch Trade Hall|4 exact spot|manor|-|near 590 592|as hall
   590 The Great Hearth|4 exact spot|inn|-|near 591|as inn
   592 The Guides' Lodge|4 exact spot|village|-|near 591|as home
  175 The Nameless Cairn|3 location|ruin|-
  171 The Silver Dragon Temple|2 independent draconic territory|temple|land|near 173 172 45 36 35|ground snow|way far north central
   588 The Silver Citadel|3 location|castle|house|ground snow|way heart
    925 The Ember Garden|4 exact spot|place|-|near 921 922|as garden|floor 1|ground wall snow
    924 The Hall of Devotion|4 exact spot|place|-|near 923 926 917|as altar|floor 0
    923 The Household Wing|4 exact spot|manor|-|near 924 921 922|as living|floor 1
    920 The Launch Galleries|4 exact spot|castle|-|as blank|floor 2
    921 The Practice Terraces|4 exact spot|place|-|near 925 923 922|as train|floor 1|ground snow
    922 The Queen's Study|4 exact spot|place|-|near 925 923 921 918|as study|floor 2
    926 The Queens' Crypt|4 exact spot|cave|-|near 924|as vault|floor -1|ground wall
    918 Rossweisse's Bedchamber|4 exact spot|manor|-|near 922|as bed|floor 2
    917 The Silver Throne Room|4 exact spot|place|-|near 924|as throne|floor 0
    919 The Silver Vaults & Archives|4 exact spot|castle|-|as archive|floor -1
   589 The Valley Settlements|3 location|village|village|ground snow hill
    927 Hearthvale|4 exact spot|village|village|near 928|as row|ground snow
     1029 The Ever-Hearth|4 exact spot|camp|-|as camp|ground snow
     1030 The Herders' Longhouses|4 exact spot|manor|-|as hall|ground wall snow
     1031 The Winter Byres|4 exact spot|farm|-|as farm|ground hill
    928 The Ice-Fishing Camp|4 exact spot|lake|-|near 927|as pool|ground snow
 30 Fresh Water Sea|2 macro-region|nation|land|near 36 5 21 169 82 137|level Northwest
  154 The Drowned Abbey|3 location|ruin|wild|level Southern shallows|ground isle
   563 The Abbey Crypts|4 exact spot|ruin|-|as ruin
  153 The Heron Isles|3 location|island|wild|ground isle
   562 The Deepwater|4 exact spot|lake|-|near 561|as pool
   561 The Isle of Bells|4 exact spot|temple|-|near 562|as church|ground sea270
 2 Great Forest of Tob|2 macro-region|nation|land|near 35 4 18 51 77 87 205|aka Tob Forest; Forest of Tob
  69 The Dead Forest of Tob|3 location|forest|-|near 64 62
  68 The False Tomb|3 location|ruin|-|near 1 51 18|later
  65 The Forest Verge Track|3 location|forest|-|near 66 63 77 87
  64 The Green Hollow|3 location|forest|-|near 69 63 51
  62 Monument of Ruin|3 location|castle|estate|near 69 67 29 151 150|level Central Reaches|ground woods wall|later always
   335 Aura's Lodge|4 exact spot|village|-|near 328 334|as home|later always
   328 The Log Hall|4 exact spot|manor|-|near 335 330 329 332|as mansion|ground wall|later always
   331 The Monument Beast Pens|4 exact spot|farm|-|near 329|as farm|later always
   330 The Monument Garrison|4 exact spot|city|-|near 328 332|as row|later always
   329 The Monument Lookouts|4 exact spot|tower|-|near 328 331|as tower|later always
   332 The Monument Stores|4 exact spot|shop|-|near 328 330 333|as store|later always
   333 The Preparation Chambers|4 exact spot|manor|-|near 332|as hall|later always
   334 The Trophy Hall|4 exact spot|manor|-|near 335|as hall|later always
  66 The Toadman Settlement|3 location|village|village|near 65 7 77|ground swamp
   337 The Toadman Platforms|4 exact spot|city|-|near 336 4|as row
   336 The Trading Margin|4 exact spot|market|-|near 337 77|as market
  67 The Twin Witches' House|3 location|manor|-|near 62 63 77
  63 The Wise King's Range|3 location|cave|-|near 65 64 67 87
 4 Great Lake|2 macro-region|lake|land|near 2 337|ground sea270 river
  76 Lizardman Villages|3 location|village|village|level Southern Marshlands|ground swamp sea270
   357 Dragon Tusk Village|4 exact spot|village|village|as row|ground swamp
    766 The Feasting Hall|4 exact spot|manor|-|near 765|as hall
    765 The Sparring Grounds|4 exact spot|camp|-|near 766 767|as yard
    767 The Survivors' Corner|4 exact spot|city|-|near 765|as row
   355 Green Claw Village|4 exact spot|village|village|as row|ground swamp
    757 The Fish Farms|4 exact spot|lake|-|near 760 756 758|as pool
    755 The Green Claw Cookhouse|5 exact spot|inn|-|near 756|as inn|ground wall
    760 The Green Claw Duelling Ground|4 exact spot|camp|-|near 757 756|as yard
    756 The Green Claw Great Lodge|4 exact spot|manor|-|near 757 755 760 759 758|as hall|ground wall
    759 The Green Claw Hatchery|4 exact spot|lake|-|near 756|as pool
    758 Zaryusu's Lodge|4 exact spot|village|-|near 757 756|as home
   358 Razor Tail Village|4 exact spot|village|village|as row|ground swamp
    769 Kyuku's Quarters|4 exact spot|village|-|near 768 770|as home
    768 The Razor Tail Armory|4 exact spot|shop|-|near 769 770|as store
    770 The Razor Tail Council Hall|4 exact spot|manor|-|near 769 768|as hall
   356 Red Eye Village|4 exact spot|village|village|as row|ground swamp
    762 The Druidic Quarter|4 exact spot|city|-|near 763 761|as row
    763 The Mud Walls|4 exact spot|road|-|near 762|as gate
    761 The Red Eye Chieftain's Lodge|4 exact spot|manor|-|near 762 764|as hall
    764 The Silent Shrine|4 exact spot|place|-|near 761|as stone
   359 Small Fang Village|4 exact spot|village|village|as row|ground swamp
    773 The Slingers' Range|4 exact spot|lake|-|near 772 771|as pool
    772 Sukyu's Lodge|4 exact spot|manor|-|near 773 771|as hall|ground wall
    771 The Watch-Perches|4 exact spot|tower|-|near 773 772|as tower
 42 Great Minotaur Nation|2 nation|nation|land|near 40 41 98|aka Minotaur Nation
  192 Tauredon|3 location|capital|village|ground town2
   631 The Labour Quarter|4 exact spot|city|-|near 629|as row
   629 The Sage's Arsenal|4 exact spot|castle|-|near 631 630|as castle
   630 The Sage's Workshops|4 exact spot|shop|-|near 629|as forge
 1 Great Tomb of Nazarick|2 sovereign site|tomb|town|near 68|aka Nazarick; The Tomb; Tomb of Nazarick
  51 The Surface|3 zone|tomb|town|near 2 68 64 326|floor 1|ground wall
   218 The Central Mausoleum|4 threshold|cave|-|near 217 219 673 669 668 670 671
    672 The Eight Sentinels|4 installation|place|-
   220 The Concealment Boundary|4 effect|place|-|near 215
   217 The Four Cardinal Mausoleums|4 structure|cave|-|near 218 216
    669 The East Mausoleum|4 structure|cave|-|near 218 216
    668 The North Mausoleum|4 structure|cave|-|near 218 216
    670 The South Mausoleum|4 structure|cave|-|near 218 216|ground wall
    671 The West Mausoleum|4 structure|cave|-|near 218 216
   216 The Graveyard|4 ground|place|-|near 217 669 668 670 671 666 665
    667 The Statue Rows|4 ground|shop|-
   219 The Log Cabin|4 structure|place|-|near 218 221 665|later
   215 The Perimeter Wall|4 structure|market|-|near 220 221
    666 The Back Gate|4 threshold|place|-|near 665 216
    665 The Front Gate|4 threshold|place|-|near 666 216 219
   221 The Wagon Yard|4 ground|cave|-|near 219 215|later
  52 The Catacombs|3 zone|tomb|town|near 673|floor 2
   222 The First Floor|3 floor|village|-|floor 2
    674 The Entrance Hall|4 chamber|place|-|near 673 677 676 678
    680 The First Gate Chamber|4 threshold|place|-|near 678 223|floor 2
    675 The Gatekeeper's Post|4 chamber|place|-|near 676|floor 2
    673 The Great Descent|4 route|place|-|near 674 52 218|floor 1
    677 The Hall of Tribute|4 chamber|place|-|near 674
    676 The Ossuary Galleries|4 corridor network|place|-|near 674 675 678 679|floor 1|ground wall
    678 The Sundered Stair|4 trap route|place|-|near 674 680 676|floor 2|ground snow
    679 The Wight Barracks|4 chamber|castle|-|near 676|floor 2
   223 The Second Floor|3 floor|cave|-|near 680|floor -1
    683 The Black Capsule|4 residence|manor|-|near 687|floor 2
    686 The Catacomb Crossroads|4 junction|cave|-|near 681 685 682|floor 2
    681 The Derelict Rope Bridge|4 route|road|-|near 686|floor 2
     939 The Chasm of Corpses|4 ground|road|-|near 685|floor 2
    685 The Embalming Halls|4 chamber|place|-|near 686 939|floor 2
    684 The Grave Vault of Adipocere|4 residence|manor|house|near 689|floor 2|ground deep
     940 Shalltear's Personal Room|4 residence|cave|-|near 942 941|as bed|floor -1
     942 The Tea Room|4 chamber|place|-|near 940 941|as parlor|floor 0
     941 The Veiled Hall|4 chamber|place|-|near 940 942|as hall|floor 0
    682 The Windowless Underground Chapel|4 chamber|cave|-|near 686|floor -1
   224 The Third Floor|3 floor|cave|-|floor 2
    690 The Lakeward Descent|4 threshold|cave|-|near 688 225|floor -1
    687 The Sealed Cells|4 chamber|place|-|near 683|floor 3
    689 Shalltear's Muster|4 chamber|place|-|near 684|floor 3
    688 The Silence|4 corridor|place|-|near 690|floor 3
  53 The Fourth Floor|3 floor|lake|town|floor -1
   229 The Causeway|4 route|place|-|near 233 225 226 691
   231 The Cavern Vault|4 terrain|cave|-|near 226
   232 The Drowned Gallery|4 chamber|cave|-|near 228 226|ground sea180
   233 The Far Shore|4 ground|cave|-|near 229 228 234
   228 The Ferryman's Stage|4 installation|place|-|near 232 233 225 226
   227 Gargantua's Berth|4 installation|cave|-|near 226
   234 The Glacial Gate|4 threshold|cave|-|near 233 235|floor 3
   225 The Landing Shore|4 ground|cave|-|near 229 228 226 690|floor 3
   230 The Submerged Ruins|4 terrain|ruin|-|near 226 691
   226 The Underground Lake|4 terrain|cave|-|near 229 231 232 228 227 225 230|floor -1
    691 The Black Water|4 terrain|place|-|near 229 230
  54 The Fifth Floor|3 floor|mountain|town|floor 1|ground snow
   235 The Arrival Shelf|4 ground|farm|-|near 236 234|ground snow
   239 The Crevasse Route|4 route|cave|-|near 236 238|ground wall snow
   241 The Frozen Prison|4 fortress|prison|house|ground snow
    697 Cocytus' Training Hall|4 chamber|prison|-|near 240|as train|floor 0|ground snow
    693 The Prison Cells|4 chamber|prison|-|near 696|as cell|floor -1|ground wall snow
    694 The Room of Nigredo|4 residence|prison|-|near 696|as doll|floor 0|ground snow
    696 The Room of Truth|4 chamber|cave|-|near 693 694|as cell|floor -1|ground snow
    695 The Three Pictures|4 spot|prison|-|as parlor|floor 0|ground snow
   237 The Glacier Sky|4 effect|cave|-|near 236|floor -1|ground snow
   236 The Ice Field|4 terrain|farm|-|near 235 239 237 242 240 238|ground snow
   242 The Jungle Gate|4 threshold|forest|-|near 236
   240 Snowball Earth|4 residence|manor|-|near 236 697
    692 The Six Crystals|4 installation|manor|-
   238 The Under-Ice|4 terrain|farm|-|near 239 236|ground snow
  55 The Sixth Floor|3 floor|forest|town|floor 1|ground hill
   249 The Amphitheater|4 structure|arena|house|near 260|ground woods
    701 The Arena Floor|4 spot|arena|-|near 703 702 700|as ring|floor 0
    703 The Arena Passage|4 threshold|arena|-|near 701|as gate|floor 0
    702 The Golem Stands|4 spot|arena|-|near 701 700|as stand|floor 0
    700 The VIP Box|4 spot|shop|-|near 701 702|as box|floor 0
   243 The Artificial Sun|4 installation|place|-|near 244|ground snow
   248 The Beast Pens|4 installation|place|-|near 245 247
   256 The Bottomless Swamps|4 terrain|place|-|near 250 251 255 253
   245 The Deep Jungle|4 terrain|forest|-|near 248 257 262 255 260 252 246 253 259 254|floor 1
   258 The Field of Flowers|4 terrain|farm|-|near 247 250 246 705
   247 The Gigantic Tree|4 residence|manor|estate|near 248 258 260|ground woods tree
    699 The Elven Quarters|4 chamber|forest|-|near 698|as tree
    698 The Hollow|4 residence|manor|house|near 699|as tree|ground round woods
     948 The Balcony|4 spot|market|-|near 947|as blank|floor 2
     947 The Guest Rooms|4 chamber|place|-|near 948 943|as guest|floor 2
     943 The Spiral Stair|4 spot|place|-|near 947 944 946|as stair|floor 0
     945 The Tree Bath|4 chamber|place|-|near 944|as baths|floor 0
     944 The Tree Kitchen|4 chamber|place|-|near 943 945|as kitchen|floor 0
     946 The Twins' Quarters|4 residence|place|-|near 943|as beds|floor 1
   250 The Green Hole|4 settlement|village|village|near 256 258 260 283|ground woods|later always
    705 The Green Hole Fields|4 spot|farm|-|near 706 704 258|as fields|later always
    706 The Green Hole Orchard|4 spot|forest|-|near 705 704|as garden|later always
    704 The Log Houses|4 spot|city|-|near 705 706|as row|later always
   251 The Huge Lake|4 terrain|lake|-|near 256 255|floor -1|ground river
   257 The Large Cave|4 chamber|cave|-|near 245 261|ground hill
   261 The Lava Gate|4 threshold|place|-|near 257 263|ground hill
   262 The Little Temple|4 structure|temple|-|near 245 252
   255 The Mangrove Forest|4 terrain|forest|-|near 256 245 251
   260 The Moon's Road|4 route|road|-|near 249 245 247 250 259
   244 The Night Sky|4 installation|place|-|near 243 246
   252 The Overgrown Ruins|4 terrain|ruin|-|near 245 262 254
   246 The Plains|4 terrain|place|-|near 245 258 244
   253 The Poisonous Pits|4 terrain|place|-|near 256 245
   259 The Trail of the Fey|4 route|place|-|near 245 260
   254 The Twisted Trees|4 terrain|place|-|near 245 252
  56 The Seventh Floor|3 floor|volcano|town|ground river
   263 The Ashfall Approach|4 ground|place|-|near 270 266 261|floor 1|ground river
   270 The Blazing Temple|4 residence|temple|house|near 263 265 268|ground deep
    708 Demiurge's Study|4 chamber|temple|-|near 709|as study|floor 0
    710 The Descent to the Eighth|4 threshold|temple|-|near 57|as stair|floor 0
    707 The Seven Evil Lords|4 installation|temple|-|as hall|floor 0
    709 The Workshops|4 chamber|place|-|near 708|as work|floor 0
   265 The Bridge of Chains|4 route|road|-|near 270 264|floor 2|ground river
   267 The Furnace Vents|4 terrain|place|-|near 266|ground river
   268 The Obsidian Galleries|4 corridor network|place|-|near 270 269 266|ground river
   269 The Old Boss Chamber|4 chamber|cave|-|near 268|ground wall
   264 The River of Lava|4 terrain|river|-|near 265 266|ground river
   266 The Slag Fields|4 terrain|farm|-|near 263 267 268 264|ground river
  57 The Eighth Floor|3 floor|desert|town|near 710
   273 The Cherry Blossom Sanctuary|4 residence|manor|-
   275 The Royal Descent|4 threshold|place|-
   272 Sephiroth|4 residence|manor|-
   271 The Wilderness|4 terrain|place|-|floor 3
   274 The World Item on the Eighth|4 installation|place|-
  58 The Ninth Floor|3 floor|manor|house|floor 1
   296 Ainz's Office|4 chamber|place|-|near 280 327 315
   295 Albedo's Quarters|4 residence|place|-|near 277 294 315|floor -1
   308 The Amenity Rooms|4 facility|place|-|near 309 306 307 281|floor -1|any
   279 The Butlers' Quarters|4 residence|place|-|near 284 286 278
   288 Casino Resort Nazarick|4 facility|place|-|near 286 300 303
   284 The Grand Dining Hall|4 facility|cave|-|near 279 297 283
   277 The Guild Members' Wing|4 residence|shop|-|near 295 305 276 280
    711 A Supreme Being's Room|4 residence|shop|-|ground snow|any
   294 The Harem Room|4 residence|shop|-|near 295
   302 The Japanese-Style Room|4 facility|place|-|near 301 303|floor -1
   309 The Laundry|4 facility|place|-|near 308 278 276
   285 Maid Cafe Pleiades|4 facility|inn|-|near 282 312|floor -1
   286 The Nazarick Bar|4 facility|inn|-|near 279 288 283 282
   306 The Nazarick Beauty Parlor|4 facility|shop|-|near 308 307 281
   298 The Nazarick Class Room|4 facility|place|-|floor -1
   291 The Nazarick Courthouse|4 facility|place|-
   290 The Nazarick Dojo|4 facility|place|-
   293 The Nazarick Funeral Home|4 facility|place|-|near 301
   297 The Nazarick Guest Room|4 facility|place|-|near 284 310
   283 The Nazarick Kitchens|4 facility|cave|-|near 284 286 282 250
   307 The Nazarick Manicure Salon|4 facility|heal|-|near 308 306
   292 The Nazarick Panic Room|4 installation|place|-|near 299
   300 The Nazarick Quiz Room|4 facility|place|-|near 288
   287 The Nazarick Theatre|4 facility|place|-|near 305
   299 The Ninja Mansion|4 facility|manor|-|near 292
   278 The NPC Quarters|4 residence|shop|-|near 279 309 276
    712 A Maid's Room|4 residence|place|-|any
   305 Photo Studio Tabula|4 facility|manor|house|near 277 287|ground deep
    732 The Angel Wing Wall Room|4 chamber|place|-|near 731 733|as parlor|floor 0|ground wall
    740 The Bull of Phalaris Room|4 chamber|place|-|near 739 741|as cell|floor 1
    736 The Hero Photo Session Room|4 chamber|place|-|near 735 737|as train|floor 0
    742 The Hound of Tindalos Room|4 chamber|place|-|near 741 743|as blank|floor 1|ground wall
    731 The Lily of the Valley Room|4 chamber|place|-|near 732 730|as garden|floor 0
    735 The Milkmaid Room|4 chamber|place|-|near 736 734|as kitchen|floor 0
    733 The Moon and Stars Room|4 chamber|place|-|near 732 734|as doll|floor 0|ground wall
    738 The Mugshot Room|4 chamber|place|-|near 737 739|as office|floor 1
    737 The Prison Meeting Room|4 chamber|prison|-|near 736 738|as cell|floor 1
    739 The Slave Wheel Room|4 chamber|place|-|near 740 738|as cell|floor 1
    730 The Studio Reception|4 chamber|shop|-|near 731|as hall|floor 0|ground wall
    741 The Sword of Damocles Room|4 chamber|place|-|near 740 742|as throne|floor 1|ground wall
    734 The Tree and Tire Swing Room|4 chamber|place|-|near 735 733|as garden|floor 0
    743 The Trolley Problem Room|4 chamber|place|-|near 742|as blank|floor 1
   310 Renner's Personal Quarters|4 residence|ruin|-|near 297|later
   276 The Residential Corridors|4 corridor network|place|-|near 277 309 278|ground wall
   280 The Round Table Room|4 chamber|shop|-|near 296 277 327
   304 Shazai Kaiken|4 facility|place|-
   281 Spa Resort Nazarick|4 facility|heal|house|near 308 306 282 289|ground deep
    724 The Bedrock Bath|4 chamber|place|-|near 723 725|as baths|floor 1
    717 The Carbonated Bath|4 chamber|place|-|near 718 716|as baths|floor 0
    721 The Cherenkov Pool|4 chamber|place|-|near 720 722|as baths|floor 1
    720 The Cold Bath|4 chamber|castle|-|near 721 719 723|as baths|floor 1
    719 The Electric Bath|4 chamber|place|-|near 720 718|as baths|floor 0
    718 The Jacuzzi|4 chamber|place|-|near 717 719|as baths|floor 0|ground wall
    714 The Jungle Bath|4 chamber|forest|-|near 715 713|as onsen|floor 0|ground river
    722 The Mixed Open-Air Bath|4 chamber|mountain|-|near 721 723|as onsen|floor 1
    715 The Roman Bath|4 chamber|place|-|near 714 716|as baths|floor 0
    723 The Sauna|4 chamber|place|-|near 724 720 722|as baths|floor 1
    713 The Spa Changing Rooms|4 chamber|place|-|near 714 725|as lockers|floor 0
    725 The Spa Lounge|4 chamber|place|-|near 724 713|as parlor|floor 1
    716 The Yuzu Bath|4 chamber|place|-|near 717 715|as baths|floor 0
   282 The Staff Canteen|4 facility|place|-|near 285 286 283 281
   311 The Throne Descent|4 threshold|cave|-
   289 Water Park Nazarick|4 facility|place|-|near 281
   301 Yamaiko Shrine|4 facility|temple|estate|near 302 293|ground woods
    727 The Chozuya|4 spot|lake|-|near 728 726|as pool
    729 The Haiden|4 spot|temple|-|near 728|as church
    728 The Sando|4 spot|road|-|near 727 729|as path
    726 The Torii|4 spot|road|-|near 727|as gate
   303 Yo Za Shitzu|4 facility|place|-|near 288 302|floor -1
  59 The Tenth Floor|3 floor|castle|town
   314 Ashurbanipal|4 facility|school|house|ground deep
    746 The Crafting Room|4 facility|place|-|near 751|as work|floor 0
    745 The Five Overlords|4 installation|place|-|as archive|floor 0
    748 The Glass Stacks|4 chamber|place|-|near 747 750|as archive|floor 1
    747 The Library Doors|4 threshold|place|-|near 748 749|as hall|floor 0
    749 The Room of Logic|4 chamber|place|-|near 747 750|as study|floor 0
    751 The Room of Magic|4 chamber|place|-|near 746 750|as work|floor 1
    750 The Room of Wisdom|4 chamber|place|-|near 748 749 751|as study|floor 1
   313 Lemegeton|4 chamber|place|-|near 312 315
    744 The Gates of Judgement|4 threshold|place|-|near 315
   312 The Room of the Pleiades Six Stars|4 chamber|place|-|near 313 285
   315 The Throne Hall|4 chamber|manor|-|near 313 296 295 744
    752 The Throne of Kings|4 installation|shop|-|near 322
  60 The Treasury|3 zone|market|town|ground wall
   316 The Chief Manager's Room|4 residence|manor|-|near 317 321
   317 The Mausoleum|4 chamber|shop|-|near 316 321
   319 The Nazarick Armory|4 chamber|place|-|near 318 320 321
   318 The Treasure Halls|4 chamber|shop|-|near 319 320
    753 The Hammer That Will Not Move|5 exact spot|place|-
   320 The Treasury Door|4 gate|mountain|-|near 319 318 321
   321 The Treasury Lobby|4 chamber|cave|-|near 316 317 319 320|ground wall
  61 The Systems of Nazarick|3 special|cave|-|level runs throughout the tomb
   322 The Administration System|4 special|place|-|near 752
   325 The Ariadne System|4 special|castle|-
   327 The Circular Notice System|4 special|place|-|near 296 280
   323 The Defense System|4 special|castle|-|near 324 326
   324 The Mercenary System|4 special|place|-|near 323
   326 The Patrol System|4 special|place|-|near 323 51
 48 The Heavenly Dragon Lord's Back|2 special|island|-|level drifting high in the sky
 34 The Kaidinias Range|2 macro-region|nation|land|near 29 151 150|ground wall
  158 The Large Walled City|3 location|city|town|near 44 151 150 152|ground wall
   571 The Canopy Inn|4 exact spot|inn|-|near 570 569|as hall
   570 The Giant-Stone Gate|4 exact spot|place|-|near 571 572 569|as yard|ground wall
   572 The Marquis's Hall|4 exact spot|city|-|near 570|as castle
   569 The Soba Recruiting Office|4 exact spot|place|-|near 571 570|as hall
 38 Karsanas City-State Alliance|2 nation|nation|land|near 6 39 46 201 200 199 650 651|aka City-State Alliance; Karnassus City-State Alliance|ground canals river wall
  179 The Alliance Circuit|3 location|road|-|near 177 176 593 200
  177 Bebard|3 location|city|village|near 179 178 180 188 176 593|ground town2
   598 The Bebard Levy Hall|4 exact spot|manor|-|near 596|as hall
   597 The Bebard Tournament Grounds|4 exact spot|arena|-|near 596|as arena
   596 The Cabelia Residence|4 exact spot|manor|-|near 598 597|as mansion|floor 1
  182 East Gaitsch|3 location|city|village|near 185 183|ground town2 river
   607 The East Bank Foundries|4 exact spot|shop|-|near 606|as forge|ground river
   606 The Gaitsch Bridge|4 exact spot|road|-|near 607 608|as bridge
  187 Franklin|3 location|city|village|near 180 184|ground town2 hill
   617 The Franklin Adventurers' Hall|4 exact spot|manor|-|near 616|as hall
   616 The Hero's Square|4 exact spot|camp|-|near 617|as yard
  185 Granvitz|3 location|castle|village|near 182 186|ground town2 wall
   613 The Levy Fields|4 exact spot|farm|-|near 612|as fields|ground wall
   612 The Plains Wall|4 exact spot|road|-|near 613|as gate
  178 Greater Ristaran|3 location|city|village|near 177 180 183|ground town2
   600 The Guild Terraces|4 exact spot|manor|-|near 599|as hall|ground hill
   601 The Mixed Quarter|4 exact spot|city|-|near 599|as row
   599 The Ristaran Exchange|4 exact spot|market|-|near 600 601|as market
  180 Karksahnas|3 location|city|village|near 177 187 178|ground town2
   602 The Debate Hall|4 exact spot|manor|-|near 603|as hall
   603 The Old Imperial Quarter|4 exact spot|city|-|near 602|as row
  186 Lee|3 location|city|village|near 185 181|ground town
   614 The Grain Exchange|4 exact spot|market|-|near 615|as market
   615 The Mill Row|4 exact spot|farm|-|near 614|as mill
  188 New Oakneis|3 location|city|village|near 177 176|ground town
   618 The New Arena|4 exact spot|arena|-|near 619|as arena
   619 The Settlers' Quarter|4 exact spot|city|-|near 618|as row
  176 Oakneis|3 location|city|village|near 179 177 188|ground town2
   593 The Contest Yards|4 location|camp|-|near 594 177 179|as yard
   594 The Old Connelier Ground|4 exact spot|arena|-|near 593 595|as arena
   595 The Organizer's Office|4 exact spot|manor|-|near 594|as hall
  181 Pepo Alo|3 location|city|village|near 186 184|ground town2 river
   604 The Floating Market|4 exact spot|market|-|near 605|as market|ground river
   605 The Hundred Stairs|4 exact spot|road|-|near 604|as path
  184 Veneria|3 location|port|village|near 187 181|ground town2 canals sea90
   610 The Grand Canal|4 exact spot|road|-|near 611|as bridge|ground canals
   611 The Mask-Makers' Row|4 exact spot|city|-|near 610|as row
  183 West Gaitsch|3 location|city|village|near 182 178|ground town2 river
   609 The Toll Tower|4 exact spot|tower|-|near 608|as tower|floor 1|ground wall
   608 The West Bank Markets|4 exact spot|market|-|near 609 606|as market
 3 Katze Plains|2 macro-region|nation|land|near 6 5 18 99 97 100 78|ground wall
  72 The Broken Towers|3 location|ruin|wild|near 73 71|ground waste ruins
   346 Broken Tower 1|4 exact spot|tower|-|near 347
   347 Broken Tower 2|4 exact spot|tower|-|near 346 348
   348 Broken Tower 3|4 exact spot|tower|-|near 347 349
   349 Broken Tower 4|4 exact spot|tower|-|near 348 350
   350 Broken Tower 5|4 exact spot|tower|-|near 349 351
   351 Broken Tower 6|4 exact spot|tower|-|near 350 352
   352 Broken Tower 7|4 exact spot|tower|-|near 351
  75 The Crater Field|3 location|ruin|-
  73 The Deep Fog|3 location|swamp|land|near 72 74|way far
   353 The Furrow|4 exact spot|place|-
   354 The Temple of the Black Star|4 site|temple|house|ground waste
    754 The Penultimate Chamber|5 exact spot|place|-|as altar|floor 0|ground wall
  70 Fort Vessel|3 location|castle|estate|near 74 5|ground wall waste
   340 The Burning Ground|4 exact spot|cave|-|near 338|as pit
   339 The Levy Camp|4 exact spot|camp|-|near 338|as camp
   338 The Vessel Earthworks|4 exact spot|castle|-|near 340 339|as castle
  71 The Free City of Vadis|3 location|city|town|near 72 6 5|ground wall
   342 The Copper Walls|4 exact spot|castle|-|near 341 344|as yard|ground wall
   345 The Mercenary Rows|4 exact spot|place|-|near 343 341|as quad
   343 The Reward Office|4 exact spot|place|-|near 345 341 344|as hall
   341 The Vadis Gate|4 exact spot|place|-|near 342 345 343|as yard
   344 The Vadis Temple|4 exact spot|temple|-|near 342 343|as church
  74 The Katze Crossing|3 location|road|-|near 73 70 17 100 85
 41 Orc Nation|2 nation|nation|land|near 27 42 43
  191 Gorhuum|3 location|capital|village|ground town2 wall poor
   628 The Clan Quarters|4 exact spot|city|-|near 626|as row
   626 The Credential House|4 exact spot|road|-|near 628 627|as gate
   627 The Gorhuum Market|4 exact spot|market|-|near 626|as market
 5 Re-Estize Kingdom|2 nation|nation|land|near 6 7 30 3 18 29 25 165 70 71|aka Kingdom of Re-Estize|ground sea-1 river wall
  83 Belvire|3 location|manor|village|level Noble heartland|ground town2 wall
   403 The Belvire Market|4 exact spot|market|-|near 401|as market
   401 The Lord's Palace|4 exact spot|castle|-|near 403 402|as castle
   402 The Retainers' Quarter|4 exact spot|city|-|near 401|as row
  79 Brackenhollow|3 location|village|village|near 77 87|level Eastern Frontier|ground hill
   374 The Byres|4 exact spot|farm|-|near 372 373 375|as farm|ground wall
   372 The Green|4 exact spot|place|-|near 374 373 375|as glade
   373 The Headman's House|4 exact spot|village|-|near 374 372 375|as home
   375 The Hunters' Path|4 exact spot|road|-|near 374 372 373|as path
  87 The Carne Track|3 location|road|-|near 79 77 78 2 65 63|level Eastern Frontier
  77 Carne Village|3 location|village|village|near 79 87 2 65 66 336 67 18|aka Carne|level Eastern Frontier|ground woods
   368 The Bareare Workshop|4 exact spot|shop|-|near 362 364|as forge|later
   363 The Carne Fields|4 exact spot|farm|-|near 366 364 360|as fields
   366 The Carne Palisade|4 exact spot|road|-|near 363 367 369|as gate|later
   361 The Chief's House|4 exact spot|village|-|near 362 360|as home
   362 The Emmot House|4 exact spot|village|-|near 368 361 364 367 360|as home
   364 The Forest Edge|4 exact spot|forest|-|near 368 363 362 365|as grove
   367 The Goblin Lodgings|4 exact spot|city|-|near 366 362 369|as row|later
   369 The Runesmiths' Workshop|4 exact spot|shop|-|near 366 367|as forge|later
   365 The Village Graves|4 exact spot|ruin|-|near 364 360|as graves
   360 The Village Square|4 exact spot|camp|-|near 363 361 362 365|as yard
  88 E-Aseberu|3 location|city|village|near 85 36|ground town2 hill wall
   409 The North Gate|4 exact spot|road|-|near 407 36|as gate
   408 The Shearing Yards|4 exact spot|farm|-|near 407|as farm|ground wall
   407 The Wool Market|4 exact spot|market|-|near 409 408|as market
  82 E-Naeurl|3 location|port|town|near 86 89 90 30 36|level Northern Coast|ground sea270
   398 The E-Naeurl Piers|4 exact spot|city|-|near 399 397|as market|ground sea-1
   400 The E-Naeurl Watchtowers|4 exact spot|farm|-|near 397|as tower
   399 The Fish Market|4 exact spot|market|-|near 398 397|as market
   397 The Log Gate|4 exact spot|village|-|near 398 400 399|as yard
  94 E-Pespel|3 location|city|village|near 78 93|ground town2
   427 The Back Lanes|4 exact spot|city|-|near 425|as row
   426 The Pespea Residence|4 exact spot|manor|-|near 425|as mansion
   425 The Pespel Market Street|4 exact spot|market|-|near 427 426|as market
  78 E-Rantel|3 location|city|town|near 87 94 85 3 18|aka E-Rantel City; Fortress City E-Rantel|ground wall
   370 E-Rantel Cemetery|3 location|ruin|village|near 384 371|ground wall graves
    774 The Cemetery Gate|4 exact spot|road|-|near 775 371|as gate|ground wall
    775 The Innermost Mausoleum|4 exact spot|temple|-|near 774 776|as church
    776 The Underground Shrine|4 exact spot|cave|-|near 775 384|as pit|floor -1
   384 The E-Rantel Sewers|4 exact spot|city|-|near 370 383 776
   382 Inner Ring|4 exact spot|manor|-|near 381 783
    787 The Mayor's Residence|4 exact spot|manor|-|near 786 778 951
    786 The VIP Villa|4 exact spot|manor|-|near 787 385
   381 Middle Ring|4 exact spot|city|-|near 382 371 383 385
    778 Adventurer's Guild Building|4 exact spot|shop|house|near 784 782 14 787|floor 0
     950 The Guild Meeting Room|4 exact spot|shop|-|near 949 951|as council|floor 1
     949 The Guild Reception Hall|4 exact spot|shop|-|near 950 951|as quest|floor 0
     951 The Guildmaster's Office|4 exact spot|place|-|near 950 949 787|as office|floor 1
    784 The Bareare Pharmacy|4 exact spot|shop|-|near 778 780
    782 The Central Plaza|4 exact spot|market|-|near 778 781 785 783
    781 Inn District|4 exact spot|inn|-|near 782|floor 0
     967 The Slumbering Lion|4 exact spot|inn|-|floor 1
    779 Magician's Guild Building|4 exact spot|shop|house
     954 The Branch Library|4 exact spot|place|-|near 956 958 957 955|as archive|floor 2
     959 The Branch Ritual Chamber|4 exact spot|place|-|near 958|as altar|floor -1
     956 The Guild Classroom|4 exact spot|shop|-|near 954|as class|floor 2
     952 The Magician's Guild Reception|4 exact spot|shop|-|near 953 955|as quest|floor 0
     953 The Scroll Shop|4 exact spot|shop|-|near 952|as store|floor 0
     958 The Secure Archive|4 exact spot|place|-|near 954 959 957|as vault|floor 3
     957 The Senior Casters' Offices|4 exact spot|place|-|near 954 958|as office|floor 3
     955 The Shielded Workshops|4 exact spot|place|-|near 954 952|as work|floor 2
    785 Momon's Residence|4 exact spot|manor|-|near 782 783
    780 Pharmacist's Guild Building|4 exact spot|shop|house|near 784
     966 The Cold Cellar|4 exact spot|place|-|near 963 965|as store|floor -1
     961 The Consultation Rooms|4 exact spot|place|-|near 960|as parlor|floor 0
     964 The Formula Laboratory|4 exact spot|place|-|near 962 965|as work|floor 2
     963 The Herb Stores|4 exact spot|forest|-|near 966 962|as store|floor 2
     962 The Preparation Laboratories|4 exact spot|place|-|near 964 963 960|as work|floor 2
     960 The Public Dispensary|4 exact spot|place|-|near 961 962|as quest|floor 0
     965 The Senior Pharmacists' Offices|4 exact spot|place|-|near 966 964|as office|floor 3
    783 Shining Golden Pavilion|4 exact spot|inn|-|near 782 785 382
   371 Outer Ring|4 exact spot|place|-|near 370 381 774
    777 The Main Gate|4 exact spot|city|-|near 85
   383 The Slum District|4 exact spot|slum|-|near 384 381
   385 The Sorcerer Kingdom Orphanage|4 exact spot|place|-|near 381 786|later
  92 E-Reeburu|3 location|city|village|near 85 8|ground town
   420 The Coaching Inns|4 exact spot|inn|-|near 419|as inn
   419 The Crossroads Market|4 exact spot|market|-|near 420 421|as market
   421 The Wagon Yards|4 exact spot|camp|-|near 419|as yard
  80 Lindmere|3 location|farm|village|near 84|level Central river country|ground river
   377 The Harvest Fields|4 exact spot|farm|-|near 376 380|as fields
   376 The Mill|4 exact spot|farm|-|near 377 379 380|as mill
   378 The Smithy|4 exact spot|shop|-|near 379 380|as forge
   379 The Village Chapel|4 exact spot|temple|-|near 376 378|as church
   380 The Wagon Lane|4 exact spot|road|-|near 377 376 378|as path
  86 The North Road|3 location|road|-|near 82 89 81 84 8|ground river
  91 Re-Blumrushur|3 location|mine|village|near 90 35 159|ground town2 hill
   416 The Blumrush Mines|4 exact spot|cave|-|near 418 417|as pit|floor -1
   418 The Blumrush Residence|4 exact spot|manor|-|near 416|as mansion
   417 The Dwarf Traders' Yard|4 exact spot|camp|-|near 416|as yard|ground wall
  89 Re-Bouroroor|3 location|city|village|near 82 86|ground town2 river
   412 The Flood Quarter|4 exact spot|city|-|near 410|as row|ground river wall
   410 The Log Booms|4 exact spot|port|-|near 412 411|as pier|ground river
   411 The Sawmills|4 exact spot|farm|-|near 410|as mill|ground river
  93 Re-Robel|3 location|port|village|near 94 21|ground town2 sea180
   424 The Grain Wharves|4 exact spot|shop|-|near 422|as store|ground sea-1
   422 The Great Harbour|4 exact spot|port|-|near 424 423|as pier|ground sea-1
   423 The Merchants' Exchange|4 exact spot|manor|-|near 422|as hall
  90 Re-Uroval|3 location|port|village|near 82 91|ground town2 sea180
   413 The Naval Harbour|4 exact spot|port|-|near 415 414|as pier|ground sea-1
   415 The Sailors' Quarter|4 exact spot|city|-|near 413|as row|ground sea-1
   414 The Uroval Shipyards|4 exact spot|camp|-|near 413|as yard
  81 Royal Capital Re-Estize|3 location|capital|town|near 86 85 795|aka Royal Capital; Re-Estize Capital; Re-Estize|ground river wall
   389 Adventurer's Quarter|4 exact spot|shop|-|near 388 395
    794 Royal Adventurer's Guild HQ|4 exact spot|shop|house
     996 The Adventurer Guildmaster's Suite|4 exact spot|place|-|near 997 998|as bed|floor 3
     994 The Adventurers' Library|4 exact spot|place|-|near 998 993|as archive|floor 2
     992 The Common Bar|4 exact spot|inn|-|near 990 993|as bar|floor 0
     997 The Mission Operations Office|4 exact spot|place|-|near 996 990|as office|floor 3
     990 The Quest-Board Hall|4 exact spot|place|-|near 992 997 999 991|as quest|floor 0
     998 The Records Archive|4 exact spot|shop|-|near 996 994 991|as archive|floor 3
     999 The Secure Equipment Storage|4 exact spot|place|-|near 990|as vault|floor -1
     993 The Senior Adventurer Lounge|4 exact spot|place|-|near 994 992 995|as parlor|floor 2
     991 The Tier Verification Office|4 exact spot|place|-|near 990 998|as office|floor 0|ground wall
     995 The Training Floor|4 exact spot|place|-|near 993|as train|floor 2
   396 The Capital Orphanage|4 exact spot|capital|-|near 386 391|later
   392 The Central Road|4 exact spot|road|-|near 386 387
   393 Gazef's House|4 exact spot|place|-|near 386 395
   388 Magician's Quarter|4 exact spot|shop|-|near 389
    793 Royal Magician's Guild HQ|4 exact spot|shop|house
     979 The Apprentice Reception|4 exact spot|shop|-|near 982 978|as quest|floor 0
     988 The Defensive Ritual Chamber|4 exact spot|place|-|near 989|as altar|floor -1
     986 The Guild Council Chamber|4 exact spot|shop|-|near 987 985|as council|floor 3|ground wall
     982 The Guild Lecture Halls|4 exact spot|shop|-|near 979 981|as class|floor 2
     989 The Magical Storage Vaults|4 exact spot|place|-|near 988 981|as vault|floor -1
     978 The Public Hall|4 exact spot|place|-|near 979 980|as hall|floor 0
     980 The Public Library|4 exact spot|place|-|near 978 984|as archive|floor 0
     987 The Restricted Archive|4 exact spot|shop|-|near 986 984|as vault|floor 3
     984 The Restricted Research Library|4 exact spot|place|-|near 980 987 983|as archive|floor 3
     985 The Royal Guildmaster's Suite|4 exact spot|place|-|near 986 983|as bed|floor 3
     983 The Senior Members' Studies|4 exact spot|shop|-|near 984 985|as study|floor 3
     981 The Working Laboratories|4 exact spot|shop|-|near 982 989|as work|floor 2
   390 Merchants' Quarter|4 exact spot|place|-|near 387 391
    795 The Eight Fingers Council Room|4 exact spot|place|-|near 81
   386 Ro-Lente Castle|4 exact spot|castle|estate|near 396 392 393 387|ground wall
    791 The Royal Treasury|4 exact spot|manor|-|near 788|as wing
    790 The Secret Passages|4 exact spot|cave|-|near 788 789|as pit
    788 Valencia Palace|4 exact spot|castle|house|near 791 790 789|as castle
     969 The Council Chamber|4 exact spot|place|-|near 968|as council|floor 0
     971 Princess Renner's Chambers|4 exact spot|place|-|near 970|as bed|floor 1
     970 The Royal Apartments|4 exact spot|castle|-|near 971 968|as bed|floor 1
     968 The Throne Room|4 exact spot|place|-|near 969 970|as throne|floor 0|ground wall
    789 The Watchtowers of Ro-Lente|4 exact spot|tower|-|near 790 788|as tower
   387 Ro-Lente District|4 exact spot|city|-|near 392 390 386 394
    792 Cathedral of the Four Gods|4 exact spot|temple|house
     975 The Earth Chapel|4 exact spot|place|-|near 976 977 974|as chapel|floor 0
     972 The Fire Chapel|4 exact spot|place|-|near 976 973|as chapel|floor 0
     976 The Main Sanctuary|4 exact spot|place|-|near 975 972 977 973 974|as altar|floor 0
     977 The Underground Crypts|4 exact spot|cave|-|near 975 976|as vault|floor -1
     973 The Water Chapel|4 exact spot|place|-|near 972 976 974|as chapel|floor 0|ground hill
     974 The Wind Chapel|4 exact spot|place|-|near 975 976 973|as chapel|floor 0
   394 The Upper District Mansion|4 exact spot|manor|-|near 387 391
   395 Vesture's Dojo|4 exact spot|place|-|near 389 393
   391 Working District|4 exact spot|place|-|near 396 390 394
  85 The Royal Road|3 location|road|-|near 88 78 92 81 9 8 74 777
  84 Vellwater|3 location|village|village|near 80 86|level Central river country|ground town river
   405 The Barge Docks|4 exact spot|port|-|near 406 404|as pier|ground sea-1 river
   406 The River Market|4 exact spot|market|-|near 405 404|as market|ground river
   404 The Toll Bridge|4 exact spot|road|-|near 405 406|as bridge|ground river
 21 Roble Holy Kingdom|2 nation|nation|land|near 23 6 30 20 25 93|aka Roble; Holy Kingdom of Roble; The Holy Kingdom|ground sea270 wall
  112 The Bayspan Ferries|3 location|road|-|near 122 118
  122 Debone|3 location|castle|village|near 112 118|level Southern Half|ground town2 wall
   514 The Debone Citadel|4 exact spot|castle|-|near 516 515|as castle
   516 The Debone Lords' Row|4 exact spot|city|-|near 514|as row|ground wall
   515 The Debone Muster Fields|4 exact spot|farm|-|near 514|as fields
  121 A Fortified Village|4 exact spot|village|-|near 116|ground wall|any
  116 The Great Wall|3 location|castle|land|near 121 117 23|level Eastern Frontier
   506 The Central Fortress|4 exact spot|castle|-|near 507 508 505
   507 A Wall Gate|4 exact spot|place|-|near 508 506
   508 A Wall Outpost|4 exact spot|camp|-|near 507 506 505|any
   505 Wallfort Ferrun|4 exact spot|castle|estate|near 508 506 117|ground wall
    853 The Ferrun Barracks|4 exact spot|city|-|near 854 852|as row
    854 The Ferrun Sally-Gate|4 exact spot|road|-|near 853 851|as gate
    852 The Ferrun Signal Tower|4 exact spot|tower|-|near 853 851|as tower
    851 The Ferrun Wall-Walk|4 exact spot|castle|-|near 854 852|as castle
  113 Hoburns|3 location|capital|town|near 120 110|ground sea180 wall
   485 Cathedral District|4 exact spot|temple|-|near 486 483 489 484|as cathedral
    838 Hoburns Cathedral|4 exact spot|temple|house
     1012 Chapel of the Earth God|4 exact spot|place|-|near 1011 1013 1014|as chapel|floor 0
     1009 Chapel of the Fire God|4 exact spot|place|-|near 1010 1013|as chapel|floor 0
     1010 Chapel of the Water God|4 exact spot|place|-|near 1009 1011 1013|as chapel|floor 0
     1011 Chapel of the Wind God|4 exact spot|place|-|near 1012 1010 1013|as chapel|floor 0|ground wall
     1013 The Great Nave|4 exact spot|place|-|near 1012 1009 1010 1011 1014|as altar|floor 0
     1014 The Hoburns Crypts|4 exact spot|cave|-|near 1012 1013|as vault|floor -1
   490 The Hoburns Gates|4 exact spot|city|-|near 488 484|as yard|ground wall
   487 Hoburns Harbor District|4 exact spot|port|-|near 486 488|as market|ground sea270
   486 Hoburns Merchants' District|4 exact spot|market|-|near 485 487 488|as market
   482 The Hoburns Royal Palace|4 exact spot|castle|house|as castle
    829 Caspond's Quarters|4 exact spot|place|-|near 824|as bed|floor 2
    826 The Hoburns Palace Library|4 exact spot|castle|-|near 822 827|as archive|floor 1
    828 The Hoburns Reception Halls|4 exact spot|place|-|near 820|as parlor|floor 0
    825 The Hoburns Treasury|4 exact spot|place|-|near 822|as vault|floor -1
    822 The Holy Council Chamber|4 exact spot|place|-|near 826 825 823 821|as council|floor 1
    823 The Holy Lords' Assembly Hall|4 exact spot|place|-|near 822 820|as hall|floor 0
    824 The Holy Queen's Apartments|4 exact spot|place|-|near 829 827|as bed|floor 2
    821 The Holy Queen's Audience Chamber|4 exact spot|place|-|near 822 820|as parlor|floor 1
    827 The Holy Queen's Chapel|4 exact spot|place|-|near 826 824|as altar|floor 2
    820 The Holy Throne Room|4 exact spot|place|-|near 828 823 821|as throne|floor 0|ground wall
   488 Hoburns Working Districts|4 exact spot|city|-|near 490 487 486|as forge
   483 Paladin Quarter|4 exact spot|castle|estate|near 485 489 484|as quad|ground wall
    831 The Combat Yards|4 exact spot|camp|-|near 834 830 832 1008|as yard
    834 The Equipment Forges|4 exact spot|shop|-|near 831 835|as forge
    837 The Order Archive|4 exact spot|manor|-|near 836 830|as wing
    836 The Order Chapel|4 exact spot|temple|-|near 837 835 830 833|as church
    835 The Paladin Barracks|4 exact spot|city|-|near 834 836|as row
    830 The Paladin Order Headquarters|4 exact spot|manor|house|near 831 837 836|as mansion|floor 0
     1008 The Captain's Quarters|4 exact spot|place|-|near 1007 831|as bed|floor 3
     1006 The Order Reception|4 exact spot|place|-|near 1007|as quest|floor 0
     1007 The Paladin Council Chamber|4 exact spot|place|-|near 1008 1006|as council|floor 2
    832 The Shielded Training Halls|4 exact spot|arena|-|near 831 833|as arena
    833 The Vow Halls|4 exact spot|manor|-|near 836 832|as hall
   489 The Prime Estate|4 exact spot|manor|-|near 485 483 484|as mansion
   484 Royal Palace District|4 exact spot|castle|-|near 485 490 483 489|as garden
  114 Kalinsha|3 location|castle|town|near 109 120|level Northern Half|ground hill wall
   491 Castle Kalinsha|4 exact spot|castle|estate|near 119 117|as castle|ground wall
    840 The Aerial Walkway|4 exact spot|road|-|near 842 839|as bridge
    850 The Castellan's Court|4 exact spot|manor|-|near 849 842|as hall
    841 The Castle Bailey|4 exact spot|camp|-|near 845 846 842 839|as yard
    845 The Castle Barracks|4 exact spot|city|-|near 841 847 849|as row
    847 The Castle Forges|4 exact spot|shop|-|near 845 846 848|as forge
    846 The Castle Stables|4 exact spot|farm|-|near 841 847|as farm
    848 The Castle Storehouses|4 exact spot|shop|-|near 847 843|as store
    844 The Innermost Tower|4 exact spot|tower|-|near 842|as tower
    849 The Kalinsha Castle Chapel|4 exact spot|temple|-|near 850 845|as church
    842 The Kalinsha Keep|4 exact spot|castle|-|near 840 850 841 844 843|as castle|floor 0
    843 The Keep Cellars|4 exact spot|cave|-|near 848 842|as pit
    839 The Long Passageway|4 exact spot|road|-|near 840 841|as gate|ground wall
   496 The Holy Knight Quarters|4 exact spot|place|-|near 498 494|as quad
   498 The Kalinsha Arsenals|4 exact spot|city|-|near 496 492|as yard
   494 Kalinsha Castle District|4 exact spot|castle|-|near 496 495|as mansion|ground hill
   497 Kalinsha Market Quarter|4 exact spot|market|-|near 493 495|as market
   493 The Kalinsha Outer Ring|4 exact spot|city|-|near 497 492|as quad|ground hill wall
   495 Kalinsha Temple Quarter|4 exact spot|temple|-|near 494 497|as church
   492 The Kalinsha Walls|4 exact spot|city|-|near 498 493|as tower|ground hill wall
  111 Lighthouse Cape|3 location|tower|-|near 110|level Western coast
  119 Limun|3 location|city|village|near 117 491|ground town wall
   509 The Limun Garrison Yard|4 exact spot|camp|-|near 510|as yard
   510 The Limun Market Cross|4 exact spot|market|-|near 509|as market
  109 Loyts|3 location|city|town|near 114 120|level Northern Half|ground wall
   475 The Loyts East Gate|4 exact spot|place|-|near 477 476|as yard
   477 The Loyts Plaza|4 exact spot|market|-|near 475 478 476|as market
   478 The Loyts Sewers|4 exact spot|place|-|near 477|as pit
   476 The Loyts West Gate|4 exact spot|city|-|near 475 477|as yard
  120 Prart|3 location|city|village|near 113 114 109|ground town2 wall
   513 The Prart Fields|4 exact spot|farm|-|near 511|as fields|ground wall
   511 The Prart Road Gate|4 exact spot|road|-|near 513 512|as gate
   512 The Prart Wagon Inns|4 exact spot|inn|-|near 511|as inn
  110 Rimun|3 location|port|village|near 113 111|level Western coast|ground town2 sea180
   479 Rimun Harbour|4 exact spot|port|-|near 480 481|as pier|ground sea-1
   480 The Rimun Naval Yard|4 exact spot|camp|-|near 479|as yard|ground wall
   481 The Rimun Sea Wall|4 exact spot|road|-|near 479|as path
  118 The Southern Coast Road|3 location|road|-|near 112 122|ground sea270 wall
  117 The Wall Road|3 location|road|-|near 116 119 505 491
 20 Slane Theocracy|2 nation|nation|land|near 23 36 32 24 7 26 22 21 102 123|aka Slaine Theocracy; The Theocracy
  105 Abelmark|3 location|castle|village|near 108 23|level Western frontier vs the Abelion Hills|ground town hill wall
   470 The Abelmark Walls|4 exact spot|road|-|near 471 472|as gate|ground wall
   471 The Garrison Chapel|4 exact spot|temple|-|near 470|as church
   472 The Wallside Farms|4 exact spot|farm|-|near 470|as farm|ground wall
  104 Baraja|3 location|temple|village|near 107|ground town
   469 The Festival Grounds|4 exact spot|camp|-|near 468 467|as yard
   468 The Pilgrim Hostels|4 exact spot|inn|-|near 469 467|as inn
   467 The Temple Precinct|4 location|temple|-|near 469 468 107|as church
  115 The Hidden Village|3 location|village|village|level Beyond the borders|ground wall woods
   501 The Command Tent|4 exact spot|camp|-|near 499 503 502|as camp
   499 The Iron Gates|4 exact spot|road|-|near 501 500 502|as gate
   500 The Palisade Walk|4 exact spot|road|-|near 499 504|as path
   503 The Sealed Stores|4 exact spot|shop|-|near 501 502|as store
   504 The Sentinels' Graves|4 exact spot|ruin|-|near 500|as graves
   502 The Waiting Houses|4 exact spot|city|-|near 501 499 503|as row
  103 Kelart's Ward|3 location|city|village|near 108 22|level Southern frontier vs the Elf Country|ground town2 wall
   465 The Field Cathedral|4 exact spot|temple|-|near 464|as church
   466 The Ward Depots|4 exact spot|shop|-|near 464|as store
   464 The Ward Drill-Fields|4 exact spot|camp|-|near 465 466|as yard
  108 The Marches Road|3 location|road|-|near 105 103 22
  107 The Pilgrim Road|3 location|road|-|near 104 106 10 467
  106 Silksuntecks|3 location|capital|village|near 107|ground town2 river|with 804 805 806 807 808 809
   474 Pontifex's Palace|4 exact spot|castle|house|as castle
    814 The Administrative Offices|4 exact spot|place|-|near 813 816|as office|floor 0
    812 The Innermost Room|4 exact spot|place|-|near 811 815|as council|floor 2
    811 The Pontifex's Apartments|4 exact spot|castle|-|near 812 817 810 819|as bed|floor 2
    817 The Pontifex's Chapel|4 exact spot|place|-|near 811 816|as altar|floor 1
    810 The Pontifex's Reliquary|5 exact spot|place|-|near 811 815|as vault|floor 1
    818 The Pontifical Crypts|4 exact spot|cave|-|near 815|as vault|floor -1
    819 The Pontifical Gardens|4 exact spot|castle|-|near 811 813|as garden|floor 0
    813 The Public Audience Hall|4 exact spot|place|-|near 814 819|as throne|floor 0
    816 The Sacred Library|4 exact spot|place|-|near 814 817|as archive|floor 1
    815 The Sacred Treasury|4 exact spot|castle|-|near 812 810 818|as vault|floor -1
   473 The Six Cathedrals|4 exact spot|forest|-|as garden|floor -1|ground river
    809 Cathedral of Darkness|4 exact spot|temple|-|near 805 807|as church|floor -1
    805 Cathedral of Earth|4 exact spot|temple|-|near 809 804|as church
    806 Cathedral of Fire|4 exact spot|temple|-|near 804 808|as church
    804 Cathedral of Light|4 exact spot|temple|-|near 805 806|as church
    807 Cathedral of Water|4 exact spot|temple|-|near 809 808|as church|ground river
    808 Cathedral of Wind|4 exact spot|temple|-|near 806 807|as church
 44 Soba|2 nation|nation|land|near 202 158|level Far East|ground wall
  195 The Marches of the East|3 location|city|-|near 635 202|ground river wall
  194 Tsargrad|3 location|capital|village|near 202|ground town2 wall snow
   635 The Amber Rows|4 location|market|-|near 636 195 202|as market
   637 The Mercenary Fields|4 exact spot|camp|-|near 636|as camp|ground wall
   636 The Tsar's Palace-Fortress|4 exact spot|castle|-|near 635 637|as castle|ground hill wall
 18 Sorcerer Kingdom|2 nation|nation|-|near 6 2 3 5 68 77 78|aka Sorcerer Kingdom of Ainz Ooal Gown|ground wall|later
 29 The Southeastern Quarantine Zone|2 macro-region|nation|land|near 34 5 62|ground wall
  151 Aina Miscegenation League|2 nation|ruin|land|near 150 152 62 34 158|ground wall
   558 Seruk No.3|3 location|ruin|village|near 152|ground town2
    887 The Giants' Avenue|4 exact spot|city|-|near 888 889|as row|ground river
    888 The League Hall|4 exact spot|manor|-|near 887|as hall
    889 The Seruk Road Barrier|4 exact spot|road|-|near 887|as gate
  150 Inveria|2 nation|ruin|land|near 151 152 62 34 158
   557 The Inverian Royal Capital|3 location|ruin|village|near 152|ground town2 ruins
    886 The Dairy Market|4 exact spot|market|-|near 884 885|as market
    884 The Invern Palace|4 exact spot|castle|-|near 886 885|as castle
    885 The Na Bel Temple|4 exact spot|temple|-|near 886 884|as church
  152 Mount Keitenias|3 location|mountain|wild|near 151 150 158 558 557 206|ground hill waste
   559 The Flat Shelf|4 exact spot|place|-|near 560|as glade
   560 The Fountain of Wisdom|4 exact spot|lake|-|near 559|as pool
 43 Troll Kingdom|2 nation|nation|land|near 27 26 41
  193 Grulmog|3 location|capital|village|ground town2
   634 The Envoys' Stockade|4 exact spot|camp|-|near 632|as yard|ground wall
   633 The Grulmog Orc Districts|4 exact spot|city|-|near 632|as row
   632 The Trolls' Great Hall|4 exact spot|castle|-|near 634 633|as castle
 33 The Verge|2 macro-region|nation|land
  157 Eryuentiu|3 location|city|village|near 156 913|ground town isle sky
   568 The Service Corridor|4 exact spot|road|-|as path|ground wall
   567 The Silent Concourse|4 exact spot|castle|-|as castle|ground wall
  156 Sea City|3 location|port|wild|near 157 36|ground isle
   566 The Descent|4 exact spot|cave|-|near 565 564|as pit
   565 The Sleeper's Chamber|4 exact spot|place|-|near 566 564|as stone
   564 The Wave Decks|4 exact spot|port|-|near 566 565|as pier|ground sea-1
 31 The Wasteland|2 macro-region|nation|land|near 27 28 147|level Far South|ground sand
  155 The Bone Roads|3 location|ruin|-
 25 The Western Coast|2 macro-region|nation|land|near 5 21|ground sea-1|way edge west
  137 Sarnvel Free Harbor|3 location|port|village|near 30 204|ground town2 sea180|way western coast
   538 The Counting-House Row|4 exact spot|city|-|near 537|as row|ground sea-1
   537 The Harbor Council House|4 exact spot|manor|-|near 538 536|as mansion|floor 1|ground sea-1
   536 Sarnvel Night Docks|4 exact spot|port|-|near 537|as pier|ground sea-1
 49 The Wild Marches|2 macro-region|ruin|land|near 202
  208 The Barrowfield of Kings|3 location|ruin|-|level old country
  211 Bown Swamp|3 location|swamp|-|level location undisclosed
  213 The Brightness Dragon Lord's Peak|3 location|mountain|-
  203 Castle of Krunui|3 location  + faction bridge|castle|house|level unnamed deep mountains|ground hill|way mountains
   655 The Gemmed Halls|4 exact spot|place|-|near 656|as vault|floor 0
   656 The Inner Circle's Chamber|4 exact spot|place|-|near 655|as council|floor 1
  214 The Deep Darkness Dragon Lord's Cavern|3 location|cave|-|floor -1
  204 The Grand Athenaeum|3 location|school|estate|near 803 137|level neutral ground|ground wall
   660 The Observation Towers|4 exact spot|tower|-|near 658|as tower
   658 The Readers' Hall|4 exact spot|manor|-|near 660 657 659|as mansion|way heart
   657 The Restricted Stacks|4 exact spot|manor|-|near 658|as wing
   659 The Scriptoria|4 exact spot|manor|-|near 658|as wing
  205 Graymarch|3 location|city|village|near 207 206 7 164 2|ground town poor|way frontier edge
   661 The Graymarch Guild Outpost|4 exact spot|manor|-|near 663 662|as hall
   663 Mud Street|4 exact spot|city|-|near 661 662|as row
   662 The Stockade Inn|4 exact spot|inn|-|near 661 663|as inn
  212 The Mountain of the Dead|3 location|mountain|-
  210 Sasasharu Ruins|3 location|ruin|wild|level location undisclosed|ground ruins
   664 The Bards' Passage|4 exact spot|cave|-|as pit
  209 The Singing Caverns|3 location|cave|-|level highland karst
  207 The Skyfall Cataract|3 location|river|-|near 205|level highland escarpment|ground river
  206 The Weeping Ruin|3 location|ruin|-|near 205 47 152|level unmapped wilds|floor 1
 17 A Border Post|4 location|road|-|near 11 9 170 74|any
 50 A Caravanserai|4 location|road|-|near 8 147 202 652|ground wall|any
 11 A City Gate|4 location|city|-|near 17 15 12 9|ground wall|any
 15 A Garrison Post|4 location|castle|-|near 11 16|any
 14 A Guild Hall|4 location|shop|-|near 12 778|any
 12 A Market Quarter|4 location|market|-|near 11 14 16|any
 19 A Market Town|4 location|market|-|any
 16 A Poor Quarter|4 location|city|-|near 15 12|any
 10 A Roadside Shrine|4 location|temple|-|near 13 107|any
 13 A Temple District|4 location|temple|-|near 10|any
 9 A Tollhouse|4 location|road|-|near 17 11 8 85 200|any
 8 A Waystation|4 location|camp|-|near 50 9 100 92 86 85|ground wall|any`;
