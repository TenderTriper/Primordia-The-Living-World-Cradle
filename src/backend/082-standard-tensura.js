
// The standard map of this world: its places, see 082-standard.js. New places come in with tools/make-standard.mjs; the rest is corrected by hand.
const STANDARD_TENSURA = `first 980
0 The Central World|1 world|nation|land|aka Cardinal World; Central World
 16 Great Forest of Jura|2 region|nation|land|near 17n 18n 19nw 20w 27w 29sw 43sw 49s 48s 44s 45s 46se 47e 50ne 304e 305e|aka Great Jura Forest; Jura Forest; Forest of Jura; Jura-Tempest Federation; Jura Tempest Federation|ground river
  73 The Sealed Cave|3 cave|cave|under|near 76s 77s 78s 79s 74sw 88n
   345 The Cave Mouth|4 spot|cave|-|near 346|as mouth
   346 The Moss Tunnels|4 spot|farm|-|near 345 347 349 350|as roots|floor -1|ground wall
   347 The Underground Lake|4 spot|lake|-|near 346 348|as water|floor -1
   348 The Sealing Chamber|4 spot|temple|-|near 347|as altar|floor -1
   349 The Hipokute Farm|4 spot|farm|-|near 346|as roots|later
   350 The Cave Laboratory|4 spot|shop|-|near 346|as forge|later
  74 The Goblin Village|3 settlement|village|village|near 73ne 87w 76ne 77ne 78ne 79ne 91w|ground woods poor|stage 0 The City
   351 The Elder's House|4 spot|village|-|near 353|as home
   352 The Palisade|4 spot|road|-|near 353|as gate
   353 The Common Ground|4 spot|camp|-|near 351 352|as yard
  76 The New Village|3 settlement|village|town|near 73n 74sw 75 88n 80s|ground river|stage 1 The City
   354 The Village Square|4 square|village|-|near 356 355 358e 360 362s 364w
   355 The Tent Rows|4 quarter|place|-|near 354 364w
   356 The Log Hall|4 hall|market|house|near 354|later|also 357
    670 The Long Room|5 room|place|-|near 672|as dining|floor 0|ground wall|also 671
    672 Haruna's Kitchen|5 room|city|-|near 670|as kitchen|floor 0|also 673
   358 Kaijin's Forge|4 workshop|shop|house|near 354w 360|also 359
    674 The Anvil Floor|5 room|place|-|near 676|as smith|floor 0|also 675
    676 Garm's Fitting Room|5 room|place|-|near 674|as store|floor 0|also 677
   360 The Weaving Shed|4 workshop|city|-|near 358 354w|also 361
   364 The Riverbank|4 riverside|river|-|near 355e 354e 367e|ground river|also 365 366
   362 The Drill Field|4 field|farm|-|near 354n|also 363
  77 Rimuru Town|3 settlement|city|town|near 73n 74sw 75 88n 89w 95sw 80s|ground river|stage 2 The City
   369 The Central Plaza|4 plaza|market|-|near 371 375 373n 381n 377w 357 359e 361e 367 368e 363s|also 370
   371 The Government Building|4 building|city|house|near 369s|also 372
    678 The Council Chamber|5 room|place|-|near 680 682|as council|floor 0|ground wall|also 679
    680 The Prime Minister's Office|5 room|market|-|near 678|as office|floor 1|also 681
    682 The Records Hall|5 room|place|-|near 678|as archive|floor 0|also 683
   373 Rimuru's Hermitage|4 building|manor|house|near 369s|also 374
    684 The Tatami Hall|5 room|place|-|near 686 688|as tatami|floor 0|also 685
    686 The Veranda Garden|5 room|manor|-|near 684|as garden|floor 0|ground hill|also 687
    688 The Hermitage Kitchen|5 room|place|-|near 684|as kitchen|floor 0|also 689
   357 The Log Hall|4 hall|market|house|near 354 369|later|also 356
    671 The Long Room|5 room|place|-|near 673|as dining|floor 0|ground wall|also 670
    673 Haruna's Kitchen|5 room|city|-|near 671|as kitchen|floor 0|also 672
   375 The Banquet Hall|4 hall|market|-|near 369w|later|also 376
   359 Kaijin's Forge|4 workshop|shop|house|near 354w 369w 361|also 358
    675 The Anvil Floor|5 room|place|-|near 677|as smith|floor 0|also 674
    677 Garm's Fitting Room|5 room|place|-|near 675|as store|floor 0|also 676
   361 The Weaving Shed|4 workshop|city|-|near 359 354w 369w|also 360
   381 The Hot Spring|4 baths|market|-|near 369s|also 382
   367 The Timber Rows|4 quarter|city|-|near 369 365w 368e
   368 The Builders' Yard|4 yard|city|-|near 367w 369w
   363 The Drill Field|4 field|farm|-|near 354n 369n 379e|also 362
   365 The Riverbank|4 riverside|river|-|near 355e 354e 367e 379|ground river|also 364 366
   377 The West Gate|4 gate|road|-|near 369e|also 378
   379 The Great Farmlands|4 fields|farm|-|near 365 363w|also 380
  78 Rimuru City|3 settlement|city|town|near 73n 74sw 75 89w 88n 80s 95sw|aka Central City Rimuru; Tempest; Capital Rimuru|ground river|stage 3 The City
   370 The Central Plaza|4 plaza|market|-|near 372 376 374n 382n 378w 367 368e 383nw 385sw 384se 386e 387w|also 369
   372 The Government Building|4 building|city|house|near 370s|also 371
    679 The Council Chamber|5 room|place|-|near 681 683|as council|floor 0|ground wall|also 678
    681 The Prime Minister's Office|5 room|market|-|near 679|as office|floor 1|also 680
    683 The Records Hall|5 room|place|-|near 679|as archive|floor 0|also 682
   374 Rimuru's Hermitage|4 building|manor|house|near 370s 383w|also 373
    685 The Tatami Hall|5 room|place|-|near 687 689|as tatami|floor 0|also 684
    687 The Veranda Garden|5 room|manor|-|near 685|as garden|floor 0|ground hill|also 686
    689 The Hermitage Kitchen|5 room|place|-|near 685|as kitchen|floor 0|also 688
   376 The Banquet Hall|4 hall|market|-|near 370w|later|also 375
   382 The Hot Spring|4 baths|market|-|near 370s|also 381
   383 The Guest Quarter|4 district|city|village|near 370se 374e|ground town|later
    690 The Guest House|5 building|manor|house|near 691 695 694|as mansion|floor 1
     909 The Reception Room|5 room|place|-|near 910 911|as parlor|floor 0
     910 The State Suites|5 room|place|-|near 909|as bed|floor 1
     911 The Guest House Garden|5 room|lake|-|near 909|as garden|floor 0
    691 The Opera House|5 building|manor|house|near 690 693|as hall
     912 The Auditorium|5 room|place|-|near 913 914|as stage|floor 0
     913 The Royal Box|5 room|place|-|near 912|as parlor|floor 1
     914 The Backstage|5 room|place|-|near 912|as lockers|floor 0
    692 The Open-Air Baths|5 baths|heal|-|near 693|as bath
    693 The Ryokan Row|5 street|city|-|near 691 692|as row
    694 The Executive Row|5 street|city|-|near 690|as row
    695 The Sarion Townhouse|5 building|place|house|near 690|as home|later
     915 The Teleport Room|5 room|place|-|near 916|as work|floor 0
     916 The Sitting Room|5 room|city|-|near 915|as parlor|floor 0
   384 The Tourism District|4 district|arena|village|near 370nw 385w 380s|ground town|later
    696 The Colosseum|5 arena|arena|house|near 390 697|as arena|later
     917 The Arena Floor|5 room|arena|-|near 918 920|as ring|floor 0
     918 The Spectator Stands|5 room|arena|-|near 917 919|as stand|floor 0
     919 The Lord's Box|5 room|arena|-|near 918|as box|floor 0
     920 The Fighters' Gallery|5 room|place|-|near 917|as gate|floor 0
    697 The Festival Grounds|5 grounds|market|-|near 696|as market
   385 The Commercial District|4 district|market|village|near 370ne 378w 384e|ground town
    698 The Market Street|5 street|market|-|near 699 700|as market
    699 Yoshida's Sweet Shop|5 shop|village|-|near 698|as home
    700 The Free Guild Federation Branch|5 guild hall|shop|house|near 698|as hall|later
     921 The Guild Counter|5 room|shop|-|near 922|as quest|floor 0
     922 The Branch Master's Office|5 room|road|-|near 921|as office|floor 1
   386 The Craft District|4 district|shop|village|near 370w 380e|ground town river
    701 The Great Forge|5 workshop|shop|house|near 702|as forge
     923 The Forge Floor|5 room|place|-|near 924|as smith|floor 0
     924 The Armory Store|5 room|shop|-|near 923|as store|floor 0
    702 The Weaving Hall|5 workshop|shop|-|near 701|as store|ground wall
   387 The Residential District|4 district|city|-|near 370e 388 366w
   388 The Town School|4 school|school|house|near 387n
    703 The Classroom|5 room|place|-|near 704|as class|floor 0|ground wall
    704 The Schoolyard|5 room|school|-|near 703|as garden|floor 0
   378 The West Gate|4 gate|road|-|near 370e 385e 389|also 377
   380 The Great Farmlands|4 fields|farm|-|near 366 384n 386w|also 379
   366 The Riverbank|4 riverside|river|-|near 355e 354e 367e 380 387e|ground river|also 364 365
   389 The Magitrain Terminal|4 station|road|-|near 378e|later
   390 The Dungeon|4 dungeon|cave|town|near 696|floor 1|later
    705 The First Floor|5 floor|cave|under|near 706
     925 The Front Desk|5 room|cave|-|near 926|as mouth
     926 The Training Hall|5 room|manor|-|near 925|as hall|floor 1
    706 The Upper Floors|5 floors|cave|-|near 705 707|floor 1
    707 The Tenth Floor|5 boss floor|cave|-|near 706 708
    708 The Twentieth Floor|5 boss floor|cave|-|near 707 709
    709 The Thirtieth Floor|5 boss floor|cave|-|near 708 710
    710 The Fortieth Floor|5 boss floor|cave|-|near 709 711|ground wall
    711 The Trap Floors|5 floors|cave|-|near 710 712
    712 The Slime Floor|5 floor|cave|-|near 711 713
    713 The Fiftieth Floor|5 boss floor|cave|-|near 712 714
    714 The Machine Floors|5 floors|mine|-|near 713 715
    715 The Sixtieth Floor|5 boss floor|mine|-|near 714 716
    716 The Haven of the Dead|5 floors|tomb|-|near 715 717
    717 Deathtopia|5 boss floor|tomb|-|near 716 718
    718 The Insect Floors|5 floors|cave|-|near 717 719|ground wall
    719 The Seventy-Ninth Floor|5 floor|cave|-|near 718 720
    720 The Eightieth Floor|5 boss floor|cave|-|near 719 721
    721 The Beast Floors|5 floors|forest|-|near 720 722|floor 2
    722 The Ninetieth Floor|5 boss floor|forest|-|near 721 723
    723 The Industrial Floors|5 floors|mine|-|near 722 724
    724 Labyrinth City|5 settlement|village|town|near 723 725
     927 The Adventurers' Inn|5 inn|inn|-|near 928 930 929 931
     928 The Equipment Shop|5 shop|shop|-|near 927
     929 The Elf Cabaret|5 club|road|-|near 927
     930 The Great Bath|5 baths|inn|-|near 927
     931 The Treant Grove|5 grove|forest|-|near 927 932
     932 The Research Facility|5 laboratory|school|house|near 931
      961 The Joint Laboratory|5 room|place|-|near 962 963|as lab|floor 0
      962 The Magitrain Workshop|5 room|shop|-|near 961|as plant|floor 0
      963 The Restricted Archive|5 room|place|-|near 961|as archive|floor 1
    725 The Tremor Floor|5 dragon floor|mountain|-|near 724 726
    726 The Thunder Floor|5 dragon floor|mountain|-|near 725 727
    727 The Frozen Floor|5 dragon floor|mountain|-|near 726 728|ground snow
    728 The Blaze Floor|5 dragon floor|volcano|-|near 727 729
    729 The Hundredth Floor|5 final floor|castle|town|near 728 730 0
     933 The Final Chamber|5 room|market|-|near 934 937
     934 The Reading Room|5 room|place|-|near 933
     935 The Lord's Laboratory|5 room|shop|-|near 937
     936 The Fairy's Laboratory|5 room|shop|-|near 937
     937 The Control Room|5 room|place|-|near 933 935 936
    730 The Hundred-and-First Floor|5 emergency floor|castle|-|near 729|floor 1
  79 Greater Rimuru|3 settlement|city|town|near 73n 74sw 75 88n 89w 95sw 80s|stage 4 The City
   964 The Central Plaza|4|market|-|listed|id central world > great forest of jura > greater rimuru > stub central plaza
   965 The Government Building|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub government building
   966 Rimuru's Hermitage|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub rimurus hermitage
   967 The Banquet Hall|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub banquet hall
   968 The Guest Quarter|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub guest quarter
   969 The Tourism District|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub tourism district
   970 The Commercial District|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub commercial district
   971 The Craft District|4|shop|-|listed|id central world > great forest of jura > greater rimuru > stub craft district
   972 The Residential District|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub residential district
   973 The Town School|4|school|-|listed|id central world > great forest of jura > greater rimuru > stub town school
   974 The Hot Spring|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub hot spring
   975 The Riverbank|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub riverbank
   976 The West Gate|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub west gate
   977 The Great Farmlands|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub great farmlands
   978 The Magitrain Terminal|4|place|-|listed|id central world > great forest of jura > greater rimuru > stub magitrain terminal
   979 The Dungeon|4|cave|-|listed|id central world > great forest of jura > greater rimuru > stub dungeon
  75 The Hilltop Grave|3 spot|forest|-|near 76 77 78 79|ground hill|at 1139 790 0|later
  80 Lake Siss|3 lake|lake|wild|near 76n 77n 78n 79n 81e 82sw 84e 93w 96s|ground swamp sea270
   391 The Siss Marshes|4 marsh|lake|-|near 392n|as pool|ground sea270
   392 The Lizardmen's Caverns|4 settlement|cave|under|near 391s|as pit
    731 The Chieftain's Hall|5 spot|castle|-|near 732|as seat|ground wall
    732 The Cavern Maze|5 spot|lake|-|near 731 733|as water
    733 The Warriors' Grotto|5 spot|manor|-|near 732|as hall
  81 The Treant Settlement|3 settlement|village|wild|near 80w 84e 94|ground woods
   393 The Dryads' Grove|4 spot|forest|-|near 394|as grove
   394 The Elder Treants' Circle|4 spot|forest|-|near 393|as tree
  82 The Ogre Village|3 settlement|village|village|near 80ne 83s 92e|ground woods hill
   395 The Chief's House|4 spot|manor|-|near 396 397|as mansion
   396 The Hillside Shrine|4 spot|place|-|near 395|as stone
   397 The Training Ground|4 spot|camp|-|near 395|as yard
  83 The Kusha Mountains|3 mountains|mountain|land|near 82n 43sw 29w 44s 252sw 92n 406
   398 The Tengu Village|4 settlement|village|village|near 399|ground hill
    734 The Elder's Hall|5 spot|manor|-|near 735 736|as hall|ground wall
    735 The Mountain Shrine|5 spot|place|-|near 734|as stone
    736 The Lookout Crag|5 spot|mountain|-|near 734|as crag
   399 The High Orc Mines|4 settlement|mine|under|near 398|at 1146 811 0 deep|later
    737 The Mine Galleries|5 spot|road|-|near 738|as way
    738 The Smelting Yard|5 spot|shop|-|near 737|as forge
  84 The Great Ameld River|3 river|river|wild|near 80w 81w 86e 85e 17n 46s|ground woods river
   400 The Merfolk Reach|4 spot|lake|-|as pool|ground river
  85 The Eastern Plains|3 plains|forest|-|near 84w 86w 50ne
  86 The Gozu and Mezu Lands|3 wilds|forest|-|near 84w 85e|ground river
  87 The Direwolf Hunting Grounds|3 wilds|forest|-|near 74e
  88 The Dwarven Road|3 road|road|wild|near 73s 76s 77s 78s 79s 102n|ground woods
   401 The Foothill Waystation|4 waystation|inn|-|near 17n|as inn
  89 The Blumund Highway|3 road|road|-|near 77e 78e 79e 90 117w|later
  90 The Highway Inn Town|3 settlement|village|village|near 89|ground woods|later
   402 The Coaching Inn|4 spot|inn|-|near 403|as inn|floor 1
   403 The Waystation Market|4 spot|market|-|near 402|as market
  91 The Kobold Hollow|3 settlement|village|village|near 74e|ground woods
   404 The Trading Stump|4 spot|market|-|near 405|as market
   405 The Elder's Den|4 spot|village|-|near 404|as home
  92 The Spider Hollows|3 wild|cave|-|near 83s 82w
  93 The Sunken Shrine|3 ruin|ruin|-|near 80e
  94 The Moonlit Glade|3 wild|forest|-|near 81
  95 The Sarion Highway|3 road|road|wild|near 77ne 78ne 79ne 263sw|ground hill|later
   406 The Kusha Pass Station|4 waystation|inn|-|near 83|as inn|later
  96 The Southern Trail|3 road|forest|-|near 294s 80n
 17 The Great Canaat Mountains|2 region|nation|land|near 16s 18 19w 50e 54n 84s 401 107|aka Canaat Mountains|ground river
  97 The Dragon's Nest|3 summit|mountain|-|near 98|ground snow
  98 The Dragon Slopes|3 slopes|mountain|-|near 97 101
  99 The Canaat High Pass|3 pass|road|-|near 19w 100|ground snow
  100 The Old Dwarf Mine|3 dungeon|mine|under|near 99
   407 The Collapsed Gallery|4 spot|road|-|near 408|as way
   408 The Deep Vault|4 spot|shop|-|near 407|as gold
  101 The Avalanche Slopes|3 wild|mountain|-|near 98|ground snow
 18 Armed Nation of Dwargon|2 nation|nation|land|near 16s 17 19w 50e|aka Dwargon; Dwarven Kingdom of Dwargon; Dwarven Kingdom
  102 Central|3 settlement|capital|under|near 88s 103e 104w 105
   409 The Great Gate|4 gate|cave|-|near 414|as mouth
   410 The Dwarven Palace|4 palace|castle|house|near 414 413 415|as seat|ground deep
    739 The Throne Room|5 room|place|-|near 740 741|as throne|floor 0
    740 The Court of Judgment|5 room|place|-|near 739|as council|floor 0
    741 The King's Study|5 room|forest|-|near 739|as study|floor 1
   411 Kaijin's Smithy|4 shop|shop|-|near 414|as forge
   412 Butterflies of the Night|4 club|manor|-|near 414|as hall
   413 The Cavern Jail|4 jail|cave|under|near 410|as cells
    742 The Cells|5 room|prison|-|near 743|as cells|ground wall
    743 The Guardroom|5 room|manor|-|near 742|as hall
   414 The Artisans' Quarter|4 district|village|-|near 409 411 412 410|as homes
   415 The Pegasus Eyrie|4 stables|cave|-|near 410|as nest
  103 East|3 settlement|city|village|near 102w 50e 108|ground town hill wall
   416 The Eastern Gate|4 gate|road|-|near 417|as gate
   417 The Engineers' Works|4 workshops|shop|-|near 416|as forge
  104 West|3 settlement|city|village|near 102e 113w|ground town hill wall
   418 The Western Gate|4 gate|road|-|near 419|as gate
   419 The Western Market|4 market|market|-|near 418|as market
  105 The Deep Mines|3 mines|mine|-|near 102 106
  106 The Mushroom Caverns|3 farms|cave|-|near 105|floor -1
  107 The Surface Watchpost|3 watchpost|tower|-|near 17
  108 The East Gate Road|3 road|road|-|near 103 310e
 19 Kingdom of Falmuth|2 nation|nation|land|near 16se 17e 18e 20s 21w 22nw 54n 99e|aka Falmuth; Farmus; Kingdom of Farmus; Farmenas; Kingdom of Farmenas
  109 Marris|3 settlement|capital|town|near 110s 113e 112w 114s 116w|ground hill wall
   420 Marris Castle|4 castle|castle|house|near 421|as castle
    744 The Throne Room|5 room|place|-|near 745 746|as throne|floor 0|ground wall
    745 The Summoning Chamber|5 room|castle|-|near 744|as work|floor -1
    746 The Royal Apartments|5 room|castle|-|near 744|as bed|floor 1
   421 The Noble Quarter|4 district|castle|-|near 420 422 423|as mansion|ground hill wall
   422 The Marris Cathedral|4 cathedral|temple|house|near 421|as cathedral
    747 The Nave|5 room|temple|-|near 748|as altar|floor 0
    748 The Archbishop's Chambers|5 room|place|-|near 747|as study|floor 1
   423 Marris Station|4 station|city|-|near 421|as yard|later
  110 The Migam Earldom|3 province|manor|land|near 109n 111w|way southern frontier forest
   424 Migamford|4 settlement|city|village|ground town river wall|way frontier
    749 The Migam Guild Hall|5 guild hall|shop|house|near 750|as hall
     938 The Guild Counter|5 room|shop|-|near 939|as quest|floor 0
     939 The Guildmaster's Office|5 room|forest|-|near 938|as office|floor 1
    750 The Earl's Manor|5 manor|manor|estate|near 749|as mansion|ground hill wall
     940 The Audience Hall|5 room|manor|-|near 941|as mansion
     941 The Garrison Yard|5 room|camp|-|near 940|as yard
  111 The Muller March|3 march|castle|-|near 110e 20s
  112 The Hermann Earldom|3 earldom|manor|-|near 109e
  113 The Falmuth Trade Road|3 road|road|wild|near 104e 109w|ground river
   425 The Toll Bridge|4 bridge|road|-|ground river
  114 Ashford|3 settlement|village|village|near 109n 115
   426 The Ashford Mill|4 spot|farm|-|near 427|as mill
   427 The Plough and Barrel|4 spot|inn|-|near 426|as inn|floor 1
  115 The Falmuth Downs|3 wild|place|-|near 114
  116 The North Coast Road|3 road|road|wild|near 109e 138w|ground swamp sea270
   428 The Saltmarsh Crossing|4 crossing|road|-|as bridge
 20 Kingdom of Blumund|2 nation|nation|land|near 16e 19n 21w 34sw 27s 43s 111n|aka Blumund; Brumund; Kingdom of Brumund
  117 Londo|3 settlement|capital|village|near 89e 118e 119e 122w 123s|ground town2
   429 Londo Castle|4 castle|castle|house|near 430|as castle
    751 The Throne Room|5 room|place|-|near 752 753|as throne|floor 0
    752 The Council Room|5 room|place|-|near 751|as council|floor 1
    753 The Queen's Garden|5 room|place|-|near 751|as garden|floor 0|ground wall
   430 The Free Guild Blumund Branch|4 guild hall|shop|house|near 429 431|as hall
    754 The Guild Counter|5 room|shop|-|near 755|as quest|floor 0
    755 The Guildmaster's Office|5 room|road|-|near 754 756|as office|floor 1
    756 The Intelligence Room|5 room|forest|-|near 755|as archive|floor 1|ground wall
   431 The Four Nations Trade House|4 headquarters|place|house|near 430 432|as mansion|later
    757 The Boardroom|5 room|place|-|near 758|as council|floor 1
    758 The Exchange Floor|5 room|place|-|near 757|as quest|floor 0|ground wall
   432 The World Central Station|4 station|camp|-|near 431|as yard|later
  118 The Forest Frontier|3 frontier|forest|-|near 117w 119w|at 1014 704 5
  119 Millbrook|3 settlement|village|village|near 117w 118e 120s|ground woods wall
   433 The Frontier Inn|4 spot|inn|-|near 434|as inn|floor 1
   434 The Hunters' Lodge|4 spot|village|-|near 433|as home
  120 The Old Silver Mine|3 dungeon|mine|under|near 119n
   435 The Upper Galleries|4 spot|road|-|near 436
   436 The Flooded Depths|4 spot|lake|-|near 435
  121 The Blumund Marsh|3 wild|swamp|-|near 123
  122 The Great West Road|3 road|road|wild|near 117e 130w
   437 The Border Toll House|4 waystation|road|-
  123 The Forest Edge Road|3 road|forest|-|near 121 117n 169s
 21 Kingdom of Englassia|2 nation|nation|land|near 19e 20e 22n 23w 54n 24s 33s 34se 31sw|aka Englassia; Ingrassia; Kingdom of Ingrassia|ground sea-1
  124 Lura|3 settlement|capital|town|near 125s 126n 127s 130e 131w 133s|ground wall
   438 The Lake Castle|4 castle|castle|house|near 439|as castle
    759 The Throne Room|5 room|lake|-|near 760 761|as throne|floor 0
    760 The Lake Terrace|5 room|lake|-|near 759|as garden|floor 0
    761 The Royal Library|5 room|castle|-|near 759|as archive|floor 1
   439 The Noble Ring|4 district|lake|-|near 438 440 441 442 443|as mansion
   440 The Sightseeing District|4 district|city|town|near 439 441 444|as garden
    762 The Inn Quarter|5 streets|inn|-|near 763 767|as hall|ground wall
    763 The Council Hall|5 hall|manor|house|near 762 764|as mansion
     942 The Assembly Chamber|5 room|place|-|near 943|as council|floor 0
     943 The Delegates' Lounge|5 room|place|-|near 942|as parlor|floor 0
    764 The Free Guild Headquarters|5 headquarters|shop|house|near 763 765 766|as mansion|floor 1
     944 The Grandmaster's Office|5 room|place|-|near 945|as office|floor 1
     945 The Guild Hall Floor|5 room|shop|-|near 944 946|as quest|floor 0
     946 The Guild Archive|5 room|shop|-|near 945|as archive|floor 1
    765 The Englassia Cathedral|5 cathedral|temple|house|near 764|as cathedral
     947 The Nave|5 room|temple|-|near 948|as altar|floor 0
     948 The Gate Chapel|5 room|temple|-|near 947 772|as chapel|floor 0
    766 The Freedom Academy|5 academy|school|house|near 764|as quad
     949 The S-Class Classroom|5 room|place|-|near 950 951 952|as class|floor 0
     950 The Headmaster's Office|5 room|school|-|near 949|as office|floor 1
     951 The Academy Dormitories|5 room|school|-|near 949|as beds|floor 1
     952 The Practice Grounds|5 room|farm|-|near 949|as train|floor 0|ground wall
    767 The Englassian Arena|5 arena|arena|house|near 762|as arena
     953 The Sand Floor|5 room|desert|-|near 954|as ring|floor 0
     954 The Arena Stands|5 room|arena|-|near 953|as stand|floor 0
   441 The Merchant District|4 district|lake|-|near 439 440 442|as market
   442 The Production District|4 district|place|-|near 439 441 443|as forge
   443 The Residential District|4 district|city|-|near 439 442|as quad
   444 The Grand Theater|4 theater|market|-|near 440|as hall
  125 The Great Western Lake|3 lake|lake|-|near 124n 198s 449|ground sea90
  126 Northmere|3 settlement|port|village|near 124s 54n 132|ground town sea270
   445 The Herring Quay|4 spot|port|-|near 446|as pier|ground sea-1
   446 The Salt Lantern|4 spot|inn|-|near 445|as inn|ground sea-1
  127 Wheatley|3 settlement|village|village|near 124n 128e
   447 The Wheatley Green|4 spot|place|-|near 448|as glade
   448 The Granary Inn|4 spot|inn|-|near 447|as inn
  128 The King's Forest|3 forest|forest|-|near 127w 129
  129 The Old Kings' Barrow|3 ruin|ruin|-|near 128|at 855 716 6
  130 The Great West Road|3 road|road|wild|near 122e 124w|ground sea270
   449 The Lakeshore Waystation|4 waystation|inn|-|near 125|as inn|ground sea270
  131 The Pilgrims' Way|3 road|road|wild|near 124e 148w
   450 The Pilgrim Shelter|4 waystation|village|-|as home
   451 The Western March Fort|4 fort|castle|-|near 23w|as castle
  132 The North Coast Road|3 road|road|-|near 126n 138n|ground sea-1
  133 The Council Road|3 road|road|-|near 124n 153s
 22 Kingdom of Siltrosso|2 nation|nation|land|near 19se 21s 54n 335n|aka Siltrosso
  134 Shia|3 settlement|capital|village|near 135e 138|ground town2 hill sea270
   452 The Rosso Palace|4 palace|castle|house|near 453 454|as castle
    768 The Hall of Elders|5 room|forest|-|near 769|as council|floor 1
    769 The Throne Room|5 room|place|-|near 768 770|as throne|floor 0|ground wall
    770 The Rosso Vault|5 room|castle|-|near 769|as vault|floor -1
   453 The Harbor of Shia|4 harbor|port|-|near 452|as pier|ground sea-1
   454 The Shadow House|4 hideout|manor|-|near 452|as mansion
  135 Kelpwick|3 settlement|port|village|near 134w 136 137 459|ground sea270
   455 The Net Sheds|4 spot|shop|-|near 456|as store
   456 The Drowned Bell|4 spot|inn|-|near 455|as inn
  136 The Seal Rocks|3 wild|place|-|near 135|at 916 642 4
  137 The Smugglers' Caves|3 dungeon|cave|under|near 135|at 934 612 4
   457 The Tide Grotto|4 spot|lake|-|near 458|ground wall
   458 The Smugglers' Hoard|4 spot|shop|-|near 457
  138 The North Coast Road|3 road|road|wild|near 116e 132s 134|ground sea270 hill
   459 The Lighthouse Rest|4 waystation|tower|-|near 135
 23 Holy Empire of Lubelius|2 nation|nation|land|near 21e 51w 28s 54n 451e|aka Lubelius; Ruberios; Holy Empire of Ruberios|ground river sand
  139 Lune|3 settlement|capital|village|near 140 144 146e 148e|ground town2 wall
   460 The Grand Cathedral|4 cathedral|temple|house|near 461 462|as church
    771 The Nave|5 room|temple|-|near 772 773|as altar|floor 0
    772 The Gate Chapel|5 room|temple|-|near 948 771|as chapel|floor 0
    773 The Cardinals' Hall|5 room|temple|-|near 771|as council|floor 1
   461 The Holy Knight Headquarters|4 headquarters|temple|estate|near 460|as castle|ground wall
    774 The Drill Yard|5 room|camp|-|near 775 776|as yard
    775 The Captain's Office|5 room|manor|-|near 774|as mansion|floor 1
    776 The Armory|5 room|shop|-|near 774|as store
   462 The Barrier Gardens|4 fields|forest|-|near 460|as garden
  140 The Sacred Mountain|3 mountain|mountain|wild|near 139 141|ground hill|way mountain
   463 The Inner Sanctuary|4 sanctuary|manor|house|as mansion
    777 The Hall of the Seven|5 room|temple|-|near 778|as council|floor 0
    778 The Hall of Absolute Defense|5 room|temple|-|near 777 779|as throne|floor 0|ground wall
    779 The Papal Residence|5 room|manor|-|near 778 780|as bed|floor 1
    780 The Hidden Stair|5 room|mountain|-|near 779 141|as stair|floor 0
  141 Night Garden|3 settlement|castle|under|near 140 780|floor -1
   464 The Queen's Court|4 hall|castle|-|near 465 466
   465 The Burial Chamber|4 chamber|ruin|-|near 464
   466 The Vampire Quarter|4 district|village|-|near 464
  142 The Long Wall|3 wall|desert|-|near 144e 145e 312w 170se 149|ground wall sand|also 143
  144 The Wheatlands|3 plains|village|-|near 139 142w
  145 The Westmarch River|3 river|river|-|near 142w|ground river sand
  146 Saint Aldric's Rest|3 settlement|village|village|near 139w 147 148
   467 The Pilgrims' Hostel|4 spot|inn|-|near 468|as inn|floor 1
   468 The Chapel of the Well|4 spot|temple|-|near 467|as church
  147 The Saints' Catacombs|3 dungeon|cave|under|near 146
   469 The Ossuary|4 spot|ruin|-|near 470
   470 The Sealed Crypt|4 spot|ruin|-|near 469
  148 The Pilgrims' Way|3 road|road|wild|near 131e 139w 146
   471 The Saint's Well|4 waystation|lake|-
  149 The Long Wall Road|3 road|road|wild|near 142 175s|ground waste
   472 The Ninth Gate Muster|4 waystation|road|-|ground sand
 24 Kingdom of Ballachia|2 nation|nation|land|near 21n 31w 33e 39s 30se|aka Ballachia
  150 Valdrin|3 settlement|capital|village|near 151s 152 153|ground town2 wall
   473 Valdrin Castle|4 castle|castle|house|near 474
    781 The Throne Room|5 room|place|-|near 782|as throne|floor 0|ground wall
    782 The Audience Hall|5 room|place|-|near 781|as parlor|floor 0
   474 The Duke's Manor|4 manor|manor|house|near 473
    783 The Duke's Hall|5 room|manor|-|near 784|as dining|floor 0
    784 The Hidden Cellars|5 room|manor|-|near 783|as cell|floor -1
  151 Brenmoor|3 settlement|village|village|near 150n|ground hill
   475 The Peat Cutters' Inn|4 spot|inn|-|near 476
   476 The Standing Stones|4 spot|place|-|near 475|ground hill
  152 The Valdrin Woods|3 forest|forest|-|near 150|at 735 805 13
  153 The Council Road|3 road|road|wild|near 133n 150 230s|ground river
   477 The Ballachian Ford|4 crossing|road|-|ground river
 25 General Kingdom of Doran|2 nation|nation|land|near 34n 41w 27e 38s|aka Doran
  154 Doranmark|3 settlement|capital|village|near 155s 156w 158s|ground town2 wall
   478 The Marshal's Keep|4 keep|castle|house|near 479|as castle
    785 The War Hall|5 room|castle|-|near 786 787|as council|floor 0
    786 The King's Chambers|5 room|camp|-|near 785|as bed|floor 1
    787 The Parade Ground|5 room|market|-|near 785|as train|floor 0
   479 The Trading Company House|4 headquarters|city|house|near 478|as hall|later
    788 The Trading Floor|5 room|place|-|near 789|as quest|floor 0
    789 The President's Office|5 room|place|-|near 788|as office|floor 1
  155 Hardstead|3 settlement|village|village|near 154n
   480 The Muster Yard|4 spot|camp|-|near 481
   481 The Veterans' Tavern|4 spot|inn|-|near 480
  156 The Proving Fields|3 wild|farm|-|near 154|at 899 833 22
  157 The Eastern Watchfort|3 fort|castle|-|near 27e
  158 The Spice Road|3 road|road|wild|near 154n 225s
   482 The Marshal's Waypost|4 waystation|village|-|as home
 26 Kingdom of Malukshure|2 nation|nation|land|near 27n 38w 43e 29ne 55s|aka Malukshure|ground sea-1
  159 Sainte-Malukshure|3 settlement|capital|village|near 160 161w 163e 164|ground town2 sea90
   483 The Seaward Palace|4 palace|castle|house|near 484
    790 The Throne Room|5 room|tower|-|near 791 792|as throne|floor 0
    791 The Royal Council Room|5 room|place|-|near 790|as council|floor 1
    792 The Shipwrights' Gallery|5 room|port|-|near 790|as study|floor 1|ground sea-1
   484 The Ocean Harbor|4 harbor|port|-|near 483|ground sea-1
  160 The Magic Tower|3 tower|tower|house|near 159
   485 The New Moon Gate|4 room|tower|-|near 487|as hall|floor 0
   486 The Archive Floors|4 room|place|-|near 487 488|as archive|floor 1
   487 The Lecture Halls|4 room|tower|-|near 485 486|as class|floor 2
   488 The Wisemen's Sanctum|4 room|tower|-|near 486|as study|floor 3
  161 Brinehaven|3 settlement|port|village|near 159e 162|ground sea90
   489 The Tidecaller's Hut|4 spot|village|-|near 490
   490 The Brinehaven Wharf|4 spot|port|-|near 489
  162 The Drowned Spire|3 ruin|tower|-|near 161
  163 The Stargazers' Cliffs|3 wild|mountain|-|near 159w|at 924 852 25
  164 The Spice Road|3 road|road|wild|near 159 261e 225w
   491 The Mages' Milestone|4 waystation|place|-
 27 Kingdom of Filtwood|2 nation|nation|land|near 16e 20n 25w 29se 26s 157w|aka Filtwood
  165 Ashenbough|3 settlement|capital|village|near 166s 169|ground town woods hill
   492 The Filtwood Palace|4 palace|castle|house
    793 The Throne Room|5 room|forest|-|near 794 795|as throne|floor 0
    794 The Sealed Ritual Hall|5 room|castle|-|near 793|as work|floor -1
    795 The Minister's Study|5 room|place|-|near 793|as study|floor 1
  166 Fernhollow|3 settlement|village|village|near 165n 167w|ground woods
   493 The Sawpit|4 spot|shop|-|near 494|as store
   494 The Fern Inn|4 spot|inn|-|near 493|as inn
  167 The Witchwood|3 forest|forest|-|near 166e 168
  168 The Mossbound Shrine|3 ruin|temple|-|near 167|at 989 829 23
  169 The Forest Edge Road|3 road|road|wild|near 123n 165 182s|ground woods
   495 The Charcoal Clearing|4 waystation|camp|-|as camp
 28 Kingdom of Coleus|2 nation|nation|land|near 23n 51w 32e 37se 55s|aka Coleus|ground sand
  170 Herbaria|3 settlement|capital|village|near 142nw 171w 172w 175n|ground town2 sand
   496 Herbaria Castle|4 castle|castle|house|near 497 498|as castle|ground sand
    796 The Throne Room|5 room|place|-|near 797 798|as throne|floor 0
    797 The Royal Guard Hall|5 room|desert|-|near 796|as train|floor 0|ground sand
    798 The Oasis Garden|5 room|castle|-|near 796|as garden|floor 0
   497 The Hot Springs of Herbaria|4 springs|heal|-|near 496|as bath|ground sand
   498 The Adventurers' Bazaar|4 market|market|-|near 496 499|as market|ground sand
   499 The Caravanserai|4 inn|camp|-|near 498|as yard|ground wall
  171 Tamarisk|3 settlement|village|village|near 170e|ground town sand
   500 The Oasis Spring|4 spring|lake|-|near 501
   501 The Caravan Market|4 market|market|-|near 500
  172 Dune's End|3 settlement|village|village|near 170e 173e|ground sand
   502 The Well Square|4 spot|lake|-|near 503|ground sand
   503 The Sand Inn|4 spot|inn|-|near 502|ground sand
  173 The Singing Dunes|3 wild|desert|-|near 172w 174|ground sand
  174 The Buried Sanctum|3 dungeon|cave|under|near 173|ground sand
   504 The Sand-Choked Hall|4 spot|manor|-|near 505|as hall
   505 The Sunken Altar|4 spot|temple|-|near 504|as altar
  175 The Long Wall Road|3 road|road|wild|near 149n 170s|ground sand
   506 The Oasis Well Halt|4 waystation|lake|-|ground wall
  143 The Long Wall|3 wall|ruin|-|near 144e 145e 312w 170se 175|ground wall sand|also 142
 29 Kingdom of Raja|2 nation|nation|land|near 16ne 27nw 26sw 43s 83e|aka Raja
  176 Varunel|3 settlement|capital|village|near 177 178 179 180 182|ground town2 hill river
   507 The Raja Palace|4 palace|castle|house|near 508
    799 The Throne Room|5 room|river|-|near 800|as throne|floor 0
    800 The Queen's Chambers|5 room|castle|-|near 799 801|as bed|floor 1
    801 The Tiara Vault|5 room|place|-|near 800|as vault|floor -1
   508 The Waterfall Market|4 market|river|-|near 507
  177 The Poisoned Lake|3 lake|lake|wild|near 176|ground sea90|at 1021 852 26
   509 The Lakebed Circle|4 spot|lake|-|as pool
  178 The Raja Gold Mine|3 mine|mine|-|near 176|at 996 857 26
  179 The Wyvern Roost|3 cliffs|mountain|-|near 176|at 1009 847 26
  180 Mistfall|3 settlement|village|village|near 176 181|ground hill river woods
   510 The Mistfall Inn|4 spot|inn|-|near 511|as inn|ground river
   511 The Rope Bridges|4 spot|road|-|near 510|as bridge
  181 The Cliff Caves|3 wild|cave|-|near 180|ground wall|at 982 849 26
  182 The Forest Edge Road|3 road|road|wild|near 169n 176|ground woods hill river
   512 The Waterfall Steps|4 waystation|river|-|as falls
 30 Kingdom of Carnada|2 nation|nation|land|near 24nw 33n 39w 41e 35s|aka Carnada|ground hill
  183 Carnel|3 settlement|capital|village|near 184e 187|ground town hill
   513 Carnel Keep|4 keep|castle|estate|near 514|ground hill wall
    802 The Great Hall|5 room|manor|-|near 803 804|as mansion
    803 The King's Solar|5 room|tower|-|near 802|as tower
    804 The Keep Yard|5 room|camp|-|near 802|as yard|ground wall
   514 The Wool Market|4 market|market|-|near 513
  184 Fleecebury|3 settlement|village|village|near 183w 185
   515 The Shearing Barn|4 spot|farm|-|near 516
   516 The Ram's Head Inn|4 spot|inn|-|near 515
  185 The Carnada Downs|3 wild|place|-|near 184 186|at 813 826 16
  186 The White Horse Hill|3 landmark|place|-|near 185|ground hill|at 758 838 16
  187 The Lake Road|3 road|road|wild|near 183 212s 202n|ground hill
   517 The Shearers' Inn|4 waystation|inn|-
 31 Kingdom of Grada|2 nation|nation|land|near 21ne 24e 32s 39se|aka Grada|ground keep180 river
  188 Gradholm|3 settlement|capital|village|near 189 192s|ground town2 river
   518 Gradholm Castle|4 castle|castle|house|near 519
    805 The Throne Room|5 room|river|-|near 806 807|as throne|floor 0|ground river
    806 The Royal Chapel|5 room|castle|-|near 805|as altar|floor 0
    807 The Battlements|5 room|river|-|near 805|as blank|floor 1|ground river
   519 The Stone Bridge|4 bridge|road|-|near 518|ground river
  189 Millford|3 settlement|village|village|near 188n 190|ground river
   520 The Ferry Landing|4 spot|port|-|near 521|as pier|ground river
   521 The Miller's Rest|4 spot|inn|-|near 520|as inn|ground river
  190 The Grada Fens|3 wetland|swamp|-|near 189 191|ground river
  191 The Pirates' Islet|3 wild|island|-|near 190|ground river|at 681 805 10
  192 The Stone Road|3 road|road|-|near 188n 197s|ground river
 32 Kingdom of Ghastone|2 nation|nation|land|near 28w 31n 39e 37s|aka Ghastone|ground hill sand
  193 Greyhold|3 settlement|capital|village|near 194s 195 197|ground town2 hill
   522 The Granite Keep|4 keep|castle|house|near 523
    808 The Hall of Oaths|5 room|castle|-|near 809 810|as throne|floor 0
    809 The Lord's Quarters|5 room|castle|-|near 808|as bed|floor 1
    810 The Watchtower|5 room|tower|-|near 808|as blank|floor 2|ground sand
   523 The Quarry Gate|4 gate|cave|-|near 522
  194 Stonecross|3 settlement|village|village|near 193n|ground hill
   524 The Masons' Lodge|4 spot|manor|-|near 525|as hall
   525 The Cross Inn|4 spot|inn|-|near 524|as inn
  195 The Grey Hills|3 hills|mine|-|near 193 196|at 683 835 11
  196 The Old Quarry Depths|3 dungeon|mine|under|near 195|at 670 837 11
   526 The Quarry Rim|4 spot|cave|-|near 527|as mouth
   527 The Black Pool|4 spot|lake|-|near 526|as water
  197 The Stone Road|3 road|road|wild|near 192n 193 221s|ground hill
   528 The Quarrymen's Rest|4 waystation|inn|-|as inn
 33 Duchy of Laquia|2 nation|nation|land|near 21n 24w 34e 30s 41se|aka Laquia|ground sea270
  198 Laquine|3 settlement|capital|village|near 125n 202s 199e|ground town sea270
   529 The Ducal Palace|4 palace|castle|house|near 530|as castle
    811 The Ducal Hall|5 room|castle|-|near 812 813|as throne|floor 0
    812 The Duke's Chambers|5 room|lake|-|near 811|as bed|floor 1
    813 The Lake Garden|5 room|lake|-|near 811|as garden|floor 0
   530 The Lakeside Promenade|4 promenade|forest|-|near 529|as garden
  199 Willowmere|3 settlement|village|village|near 198w 200|ground sea270
   531 The Boathouse Inn|4 spot|inn|-|near 532
   532 The Reed Docks|4 spot|port|-|near 531|ground sea-1
  200 The Lake Isles|3 islands|lake|-|near 199 201|at 795 797 17
  201 The Drowned Chapel|3 ruin|lake|-|near 200|at 817 798 17
  202 The Lake Road|3 road|lake|-|near 198n 187s
 34 Kingdom of Larbach|2 nation|nation|land|near 20ne 21nw 33w 25s 41sw|aka Larbach
  203 Larburg|3 settlement|capital|village|near 204s 206 207s|ground town hill
   533 Larburg Castle|4 castle|castle|house|near 534
    814 The Throne Room|5 room|forest|-|near 815 816|as throne|floor 0
    815 The Royal Brewery|5 room|castle|-|near 814|as store|floor -1
    816 The Castle Yard|5 room|castle|-|near 814|as garden|floor 0
   534 The Brewers' Square|4 square|market|-|near 533
  204 Hopsworth|3 settlement|village|village|near 203n 205
   535 The Hop Gardens|4 spot|farm|-|near 536|as fields
   536 The Foaming Tankard|4 spot|inn|-|near 535|as inn
  205 The Barley Plains|3 wild|village|-|near 204|at 921 780 19
  206 The Old Brewery Cellars|3 dungeon|ruin|under|near 203|at 941 708 19
   537 The Cask Vaults|4 spot|shop|-|near 538|as stores
   538 The Deep Cellar|4 spot|cave|-|near 537|as pit
  207 The Brewers' Road|3 road|road|wild|near 203n 240sw
   539 The Barrel Waystation|4 waystation|inn|-|as inn
 35 Kingdom of Rostia|2 nation|nation|land|near 30n 36w 40e 55s|aka Rostia|ground sea-1
  208 Rosthaven|3 settlement|capital|village|near 212n 209e 210|ground town2 sea90
   540 The Rosthaven Keep|4 keep|castle|house|near 541|as castle
    817 The Throne Room|5 room|place|-|near 818 819|as throne|floor 0
    818 The Admiralty|5 room|castle|-|near 817|as study|floor 0
    819 The Sea Gate|5 room|castle|-|near 817|as hall|floor 0
   541 The Harbor Market|4 market|market|-|near 540|as market|ground sea-1
  209 Saltby|3 settlement|village|village|near 208w|ground sea90
   542 The Salt Pans|4 spot|lake|-|near 543|as pool
   543 The Pearl Divers' Hall|4 spot|manor|-|near 542|as hall|ground wall
  210 The Sheltered Bay|3 bay|port|-|near 208 211|ground sea-1|at 766 859 20
  211 The Wreckers' Reef|3 reef|ruin|-|near 210|at 754 857 20
  212 The Lake Road|3 road|road|wild|near 187n 208s|ground swamp sea90
   544 The Salt Flats Bridge|4 bridge|road|-
 36 Republic of Zamund|2 nation|nation|land|near 39n 37w 35e 55s|aka Zamund
  213 Zamaren|3 settlement|capital|village|near 214n 215 216|ground town2 river
   545 The Senate House|4 government hall|manor|house|near 546|as mansion
    820 The Senate Chamber|5 room|place|-|near 821 822|as council|floor 0
    821 The Consuls' Offices|5 room|place|-|near 820|as office|floor 1
    822 The Public Gallery|5 room|place|-|near 820|as parlor|floor 1
   546 The Grand Forum|4 square|market|-|near 545|as market
   547 The Sunken Vaults|4 dungeon|place|under|as pit
    823 The Strongroom|5 spot|shop|-|near 824
    824 The Flooded Ledger Hall|5 spot|lake|-|near 823
  214 Grainhold|3 settlement|village|village|near 213s
   548 The Exchange Barn|4 spot|farm|-|near 549
   549 The Counting House Inn|4 spot|inn|-|near 548
  215 The Zamund Coast|3 coast|castle|-|near 213 550|at 713 864 15
  216 The Council Road|3 road|road|wild|near 213 230n|ground sea90
   550 The Coast Gate Inn|4 waystation|inn|-|near 215|as inn
 37 Republic of Boruss|2 nation|nation|land|near 28nw 32n 36e|aka Boruss|ground sand
  217 Borusk|3 settlement|capital|village|near 218s 220n 221|ground town2 hill
   551 The Assembly House|4 government hall|shop|house|near 552|as mansion
    825 The Assembly Chamber|5 room|shop|-|near 826|as council|floor 0
    826 The Clerks' Hall|5 room|shop|-|near 825|as office|floor 0
   552 The Iron Market|4 market|market|-|near 551|as market
  218 Cindervale|3 settlement|village|village|near 217n 219|ground hill
   553 The Pithead|4 spot|cave|-|near 554
   554 The Black Kettle Inn|4 spot|inn|-|near 553
  219 The Iron Hills|3 hills|mine|-|near 218
  220 The Slag Fields|3 wasteland|farm|-|near 217|at 677 857 12
  221 The Stone Road|3 road|road|wild|near 197n 217|ground hill rift
   555 The Iron Bridge|4 bridge|road|-|ground river
 38 Kingdom of Spiru|2 nation|nation|land|near 25n 40w 26e 55s|aka Spiru|ground sea-1 keep90 river
  222 Spirun|3 settlement|capital|village|near 223s 225|ground town2 river
   556 Spirun Palace|4 palace|castle|house|near 557
    827 The Throne Room|5 room|place|-|near 828 829|as throne|floor 0
    828 The Spice Treasury|5 room|castle|-|near 827|as vault|floor -1
    829 The Palace Gardens|5 room|castle|-|near 827|as garden|floor 0|ground wall
   557 The Spice Bazaar|4 market|market|-|near 556
  223 Saffron Wells|3 settlement|village|village|near 222n 224|ground river
   558 The Dye Vats|4 spot|lake|-|near 559|as pool|ground river wall
   559 The Saffron Inn|4 spot|inn|-|near 558|as inn
  224 The Indigo River|3 river|river|-|near 223|ground river
  225 The Spice Road|3 road|road|wild|near 158n 164e 222
   560 The Spice Caravan Halt|4 waystation|camp|-|ground wall
   561 The Old Caravan Ruins|4 ruin|ruin|-
 39 Kingdom of Morapha|2 nation|nation|land|near 31nw 24n 32w 30e 36s|aka Morapha
  226 Moraph|3 settlement|capital|village|near 227s 228 230|ground town2 hill wall
   562 The Moraph Citadel|4 citadel|castle|house|near 563
    830 The Throne Room|5 room|place|-|near 831 832|as throne|floor 0
    831 The War Room|5 room|mountain|-|near 830|as council|floor 1
    832 The Inner Bailey|5 room|castle|-|near 830|as train|floor 0|ground wall
   563 The Pilgrims' Road|4 road|road|-|near 562
  227 Kneelstone|3 settlement|village|village|near 226n|ground hill
   564 The Kneeling Rock|4 spot|mountain|-|near 565|ground hill
   565 The Penitents' Hostel|4 spot|inn|-|near 564
  228 The Morapha Highlands|3 highlands|mountain|-|near 226 229|at 701 833 14
  229 The Hermits' Caves|3 caves|cave|-|near 228|at 714 836 14
  230 The Council Road|3 road|road|wild|near 153n 216s 226|ground hill
   566 The Highland Pass|4 waystation|place|-|as stone|ground snow
 40 Kingdom of Malbarath|2 nation|nation|land|near 41n 35w 38e|aka Malbarath
  231 Malbareth|3 settlement|capital|village|near 232w 235n|ground town2
   567 The Malbareth Palace|4 palace|castle|house|near 568
    833 The Throne Room|5 room|place|-|near 834 835|as throne|floor 0
    834 The Royal Archive|5 room|castle|-|near 833|as archive|floor 1
    835 The Sun Court|5 room|castle|-|near 833|as garden|floor 0
   568 The Old Market|4 market|market|-|near 567
  232 Elderwick|3 settlement|village|village|near 231e 233 234
   569 The Old Mill|4 spot|farm|-|near 570
   570 The Herald's Inn|4 spot|inn|-|near 569
  233 The First Kings' Ruins|3 ruin|ruin|-|near 232|ground hill|at 789 861 21
  234 The Elderwood|3 forest|forest|-|near 232|at 812 860 21
  235 The Brewers' Road|3 road|road|wild|near 231s 240n
   571 The Old Kings' Milestone|4 waystation|place|-
 41 Town of Guratol|2 free town|nation|land|near 33nw 34ne 30w 25e 40s|aka Guratol|ground wall
  236 Guratol Town Hall|3 town hall|market|house|near 237
   572 The Mayor's Office|4 room|market|-|near 573|as office|floor 1
   573 The Council Room|4 room|city|-|near 572|as council|floor 0
  237 The Guratol Market|3 market|market|-|near 236 240 238 239|at 891 809 18
  238 The Caravan Yards|3 spot|village|-|near 237|at 881 816 18
  239 The Wayfarers' Inn|3 spot|inn|-|near 237|at 848 823 18
  240 The Brewers' Road|3 road|road|wild|near 207ne 235s 237
   574 The Four Ways Stone|4 waystation|place|-
 42 Republic of Ulgracia|2 nation|nation|land|near 43n 55s 251n 336sw|aka Ulgracia
  241 Galut|3 settlement|capital|village|near 242 243n 245|ground town2
   575 The Contract Altar|4 altar|place|-|near 576 577|as stone
   576 The Republic Hall|4 hall|manor|house|near 575|as mansion
    836 The Assembly Chamber|5 room|place|-|near 837|as council|floor 0
    837 The Spirit Registry|5 room|place|-|near 836|as archive|floor 0
   577 The Farmers' Market|4 market|market|-|near 575|as market
  242 Ulg Nature Park|3 forest|forest|wild|near 241 244|ground woods
   578 The Great Rock|4 rock|mountain|-|near 0
  243 Sprigwell|3 settlement|village|village|near 241s
   579 The Spirit Fields|4 spot|farm|-|near 580
   580 The Sprigwell Inn|4 spot|inn|-|near 579
  244 The Spirit Spring|3 spring|place|-|near 242|at 962 1036 28
  245 The Spirit Coast Road|3 road|road|wild|near 241 262n|ground sea90
   581 The Spirit Shrine Bridge|4 bridge|road|-|ground river
 43 Sorcerous Dynasty of Sarion|2 nation|nation|land|near 16ne 20n 26w 29n 42s 44e 49e 56s 83ne|aka Sarion; Thalion; Sorcerous Dynasty of Thalion
  246 Elmine Sarion|3 capital|capital|village|near 247e 248s 249w 250n 587e 261w 263ne|ground town2 woods tree
   582 The Tree Palace|4 palace|manor|house|near 583 584 586|as castle|ground round woods
    838 The Throne Hall|5 room|place|-|near 839 840|as throne|floor 0
    839 The Imperial Chambers|5 room|place|-|near 838|as bed|floor 1
    840 The Canopy Court|5 room|place|-|near 838|as garden|floor 2
   583 The Root Gate|4 gate|road|-|near 582 586|as gate
   584 The Canopy Terraces|4 district|city|-|near 582 585|as row
   585 The Airship Moorings|4 docks|camp|-|near 584 853s|as yard|ground sea-1
   586 The Magus Hall|4 hall|manor|house|near 582 583|as hall|ground round woods
    841 The Sorcery Laboratory|5 room|forest|-|near 842|as work|floor 0
    842 The Homunculus Workshop|5 room|shop|-|near 841|as lab|floor 1
  247 Kingdom of Grimwald|3 kingdom|manor|land|near 246w 254e 595e
   587 The Grimwald Estate|4 estate|manor|house|near 246w
    843 The Archduke's Study|5 room|place|-|near 844|as study|floor 1
    844 The Hall of Houses|5 room|manor|-|near 843 845|as council|floor 0
    845 The Estate Gardens|5 room|manor|-|near 844|as garden|floor 0
  248 Kingdom of Aelvarre|3 kingdom|city|land|near 246n 253s|ground river
   588 The Aelvarre Vineyards|4 vineyards|river|-|near 589|ground river
   589 Vinmere|4 town|city|village|near 588|ground town river
    846 The Wine Cellars|5 room|shop|-|near 847|as store
    847 The Aelvarre Hall|5 room|manor|-|near 846|as mansion
  249 Kingdom of Sylmira|3 kingdom|city|land|near 246e 256w
   590 The Moth Forests|4 forest|place|-|near 597w
  250 Kingdom of Lorivane|3 kingdom|city|land|near 246s 252n 257w
   591 The Lorivane Libraries|4 libraries|forest|-|near 598w
  251 Kingdom of Eshtaril|3 kingdom|port|land|near 254n 42s 253w|ground sea-1
   592 Eshmere|4 town|port|village|near 262|ground town sea90
    848 The Eshmere Harbor|5 spot|port|-|near 849|as pier|ground sea-1
    849 The Sailors' Rest|5 spot|inn|-|near 848|as inn|ground sea-1
  252 Kingdom of Valdessa|3 kingdom|city|land|near 250s 83n 258e
   593 The Valdessa Watchposts|4 watchposts|mountain|-|near 263 599e
  253 Kingdom of Myrthal|3 kingdom|city|land|near 251e 248n 259w|ground wall
   594 The Herb Gardens of Myrthal|4 gardens|place|-|near 600w|ground wall
  254 Kingdom of Quellaine|3 kingdom|city|land|near 247w 255ne 251s
   595 The Horse Plains|4 plains|place|-|near 596ne 247w
  255 Kingdom of Orinvale|3 kingdom|city|land|near 258n 254sw
   596 Orinford|4 town|village|village|near 595sw|ground town
    850 The Caravan Court|5 spot|camp|-|near 851|as yard
    851 The Toll Office|5 spot|road|-|near 850|as gate
  256 Kingdom of Teshwyn|3 kingdom|city|land|near 259s 249e 257n
   597 The Glassworks|4 workshops|place|-|near 604w 590e
  257 Kingdom of Caelith|3 kingdom|city|land|near 256s 250e
   598 The Star Domes|4 observatories|castle|-|near 591e
  258 Kingdom of Ninaveth|3 kingdom|city|land|near 252w 255s
   599 The Deepwood|4 forest|forest|-|near 593w|way forest
  259 Kingdom of Rhosmere|3 kingdom|city|land|near 253e 256n
   600 The Reed Marshes|4 marshes|farm|-|near 594e
  260 The Resort Island|3 island|island|land|near 56 338|ground hill
   601 The Island Town|4 town|island|village|near 602 603|ground town isle
    852 The Beach Promenade|5 spot|forest|-|near 853|as garden
    853 The Sky Ship Pier|5 pier|port|-|near 585n 852|as pier
   602 The Resort Villa|4 villa|manor|estate|near 601|ground hill sea90
    854 The Grand Terrace|5 room|forest|-|near 855|as garden
    855 The Guest Wing|5 room|manor|-|near 854|as mansion
   603 The Sea Cavern|4 cave|cave|-|near 601
  261 The Spice Road|3 road|road|wild|near 164w 246e
   604 The Teshwyn Gate|4 gate|road|-|near 597e
  262 The Spirit Coast Road|3 road|road|-|near 245s 592|ground sea270
  263 The Sarion Highway|3 road|road|-|near 95ne 246sw 593|later
 44 Harpy Queendom of Fulbrosia|2 nation|nation|land|near 16n 43w 49n 48n 45e 55s 83n|aka Fulbrosia; Flubrosia
  264 Jia|3 capital|capital|village|near 265 266 267s|ground town2 hill
   605 The Queen's Aerie|4 palace|castle|house|near 607 608 606|as castle|ground sky
    856 The Throne Perch|5 room|place|-|near 857 858|as throne|floor 0
    857 The Heaven Fliers' Roost|5 room|place|-|near 856|as beds|floor 0|ground wall
    858 The Queen's Chambers|5 room|place|-|near 856|as bed|floor 1
   606 The Sky Tower|4 palace|tower|house|near 605|as tower|ground sky|later
    859 The Sky Throne Hall|5 room|tower|-|near 860|as throne|floor 2|later
    860 The Observation Deck|5 room|tower|-|near 859|as blank|floor 3|later
   607 The Cliff Terraces|4 district|city|-|near 605 609|as row
   608 The Gryphon Roosts|4 roost|mountain|-|near 605|as crag
   609 The Envoys' Stair|4 stair|road|-|near 607|as path
  265 The Jewel Mines|3 mines|mine|-|near 264
  266 The Wind Caves|3 caves|cave|-|near 264|ground wall
  267 The Peninsula Tip|3 coast|place|-|near 264n
 45 Beast Kingdom of Eurazania|2 nation|nation|land|near 16n 48nw 44w 46e 55s|aka Eurazania|ground river
  268 Laura|3 capital|capital|village|near 270 271 273 274 276e|ground town2
   610 The Beast Master's Palace|4 palace|castle|house|near 611
    861 The Throne Hall|5 room|place|-|near 862 863|as throne|floor 0
    862 The Beastketeers' Hall|5 room|place|-|near 861|as dining|floor 0
    863 The Palace Gardens|5 room|castle|-|near 861|as garden|floor 0
   611 The Proving Grounds|4 arena|camp|-|near 610
  269 Novaris|3 capital|village|village|near 270 271 277e|ground town|at 1330 870 32|later
   612 Novaris Castle|4 castle|castle|house|floor 1|later
    864 The Sky Room|5 room|castle|-|near 865|as living|floor 1|later
    865 The Throne Hall|5 room|castle|-|near 864 866|as throne|floor 0|later
    866 The Great Kitchen|5 room|castle|-|near 865|as kitchen|floor 0|later
  270 The Plantation Lands|3 farmland|village|-|near 269 268 272
  271 The Gold Seams|3 mines|mine|-|near 269 268|ground river
  272 Fangridge|3 settlement|village|village|near 270 275
   613 The Tribute Sheds|4 spot|shop|-|near 614|as store
   614 The Fruit Presses|4 spot|farm|-|near 613|as farm
  273 The Thunder Tiger Plains|3 plains|farm|-|near 268
  274 The Lion's Rock|3 landmark|mountain|-|near 268
  275 The Southern Trail|3 road|road|wild|near 294n 272|ground woods
   615 The Tribute Post|4 waystation|shop|-|as store
  276 The Three Lands Road|3 road|road|-|near 268w 281e
 46 The City of the Forgotten Dragon|2 nation|nation|land|near 16nw 45w 47n 55s 84n|aka Forgotten Dragon City; City of the Forgotten Dragon
  277 Dragon's Village|3 capital|capital|village|near 269w 278 279s 281
   616 The Central Temple|4 temple|temple|house|near 617
    867 The Sanctum|5 room|temple|-|near 868 869|as altar|floor 0
    868 The Offering Storehouse|5 room|temple|-|near 867|as store|floor 0
    869 The Priests' Quarters|5 room|temple|-|near 867|as beds|floor 1
   617 The Distribution Square|4 square|market|-|near 616
  278 The Offering Lake|3 lake|lake|-|near 277
  279 Scalehold|3 settlement|village|village|near 277n 280
   618 The Scalehold Altar|4 spot|place|-|near 619
   619 The Common Fields|4 spot|farm|-|near 618
  280 The Dragon Bones|3 landmark|ruin|-|near 279
  281 The Three Lands Road|3 road|road|wild|near 276w 277 287n
   620 The Faithful's Rest|4 waystation|inn|-|as inn
 47 Puppet Nation of Jistav|2 nation|nation|land|near 16w 50n 46s|aka Jistav; Dhistav; Puppet Nation of Dhistav
  282 Amrita|3 capital|capital|village|near 283 284 285s 286 287s|ground town2
   621 The Royal Castle|4 castle|castle|house|near 622|as castle|floor -1
    870 The Conference Room|5 room|castle|-|near 871|as council|floor 1
    871 The King's Office|5 room|place|-|near 870 872 873|as office|floor 1
    872 The Guest Room|5 room|castle|-|near 871|as guest|floor 1|ground wall
    873 The Treasury|5 room|castle|-|near 871 874|as vault|floor -1
    874 The Sealed Door|5 room|slum|-|near 873 875|as blank|floor -1
   622 The Undercity|4 hidden city|slum|under|near 621|as pit
    875 The Geofront|5 district|village|-|near 874 876|as homes|floor -1
    876 The Golem Halls|5 halls|manor|-|near 875 877|as hall
    877 The Mausoleum|5 tomb|ruin|-|near 876|as tomb
  283 The Forbidden Land|3 cursed land|ruin|-|near 282
  284 The Slave Fields|3 plantations|farm|-|near 282
  285 Threadmoor|3 settlement|village|village|near 282n|ground town
   623 The Puppet Workshops|4 spot|shop|-|near 624|as store
   624 The Silent Inn|4 spot|inn|-|near 623|as inn
  286 The Dark Elf Woods|3 forest|forest|-|near 282w
  287 The Three Lands Road|3 road|road|wild|near 281s 282n
   625 The Checkpoint of Strings|4 waystation|road|-|as gate
   626 The Hanged Crossroads|4 landmark|forest|-|as tree
 48 Orc Kingdom of Orbic|2 nation|nation|land|near 16n 49w 44s 45se|aka Orbic
  288 Orvak|3 capital|capital|village|near 289 291 292s 293 294|ground town poor waste
   627 The Orc King's Hall|4 hall|manor|house|as mansion|ground waste
    878 The Throne Hall|5 room|forest|-|near 879|as throne|floor 0
    879 The Feasting Hall|5 room|place|-|near 878 880|as dining|floor 0|ground wall
    880 The Empty Granary|5 room|city|-|near 879|as store|floor 0
  289 The Ten Tribes' Lands|3 territories|village|-|near 288|at 1195 838 30
  290 The Rift Scar|3 rift|cave|-|near 291
  291 The Barren Fields|3 farmland|farm|-|near 288 290
  292 Mudwallow|3 settlement|village|village|near 288n|ground waste poor
   628 The Chief's Longhouse|4 spot|manor|-|near 629|as hall|ground wall
   629 The Dry Well|4 spot|cave|-|near 628|as pit
  293 The Old Brewhouse Ruins|3 ruin|ruin|-|near 288|ground wall
  294 The Southern Trail|3 road|road|wild|near 96n 275s 288|ground waste
   630 The Bone-Dry Cistern|4 waystation|cave|-|as pit
 49 Heavenly Nation of Angelus|2 nation|nation|land|near 16n 43w 48e 44s|aka Angelus
  295 Seraphel|3 capital|capital|village|near 296s|ground town2 wall
   631 The Angel Cathedral|4 cathedral|temple|house|near 632|as church
    881 The Reliquary|5 room|temple|-|near 882|as vault|floor 0
    882 The Sanctum of Wings|5 room|place|-|near 881|as altar|floor 0
   632 The Angel Research Facility|4 laboratory|manor|house|near 631|as mansion
    883 The Golem Forge|5 room|place|-|near 884|as smith|floor 0
    884 The Laboratory|5 room|place|-|near 883|as lab|floor 0
  296 Featherfall|3 settlement|village|village|near 295n 297
   633 The Wing Chapel|4 spot|temple|-|near 634
   634 The Feather Market|4 spot|market|-|near 633
  297 The Angel's Crater|3 crater|farm|-|near 296|at 1047 894 29
 50 The Eastern Empire|2 nation|nation|land|near 16sw 17w 18w 54n 47s 85sw 103w|aka Eastern Empire; Nasca Namrium Ulmeria United Eastern Empire|ground sea-1 wall
  298 Nasca|3 capital|capital|town|near 299 301w 302e 306n 307e 309w 310w|ground wall
   635 The Imperial Palace|4 palace|castle|house|near 636 637n|as castle
    885 The Throne Room|5 room|mountain|-|near 886 888|as throne|floor 0
    886 The War Council Chamber|5 room|forest|-|near 885 887|as council|floor 1
    887 The Guardians' Barracks|5 room|place|-|near 886|as beds|floor 0
    888 The Inner Court|5 room|place|-|near 885|as garden|floor 0|ground wall
   636 The House of Peers|4 hall|manor|house|near 635|as mansion
    889 The Peers' Chamber|5 room|place|-|near 890|as council|floor 0
    890 The Officials' Bureau|5 room|place|-|near 889|as office|floor 0
   637 The Military District|4 district|castle|-|near 635s 638|as quad
   638 The Airship Docks|4 docks|port|-|near 637|as yard|ground sea-1
  299 Scorching God Mountain|3 volcano|volcano|wild|near 298 300|ground waste hill
   639 The Summit Shrine|4 shrine|temple|-
  300 The Ashwater Lake|3 lake|lake|-|near 299|ground sea90
  301 The Namrium Province|3 province|city|land|near 298e 303s 304w 651
   640 Namris|4 city|city|village|ground town2
    891 The Arcane Academy|5 academy|school|house|near 892|as mansion
     955 The Grand Lecture Hall|5 room|school|-|near 956|as class|floor 0
     956 The Restricted Stacks|5 room|place|-|near 955|as archive|floor 1
    892 The Old Royal Quarter|5 quarter|city|-|near 891|as row
    893 The Namrium Vaults|5 dungeon|place|under|as pit
     957 The Outer Vault|5 spot|shop|-|near 958|as gold|ground wall
     958 The Warded Hall|5 spot|temple|-|near 957|as altar
  302 The Ulmeria Province|3 province|city|land|near 298w 307|ground river|way eastern
   641 Ulmerhold|4 city|city|village|ground town2 river
    894 The Union Hall|5 hall|manor|house|near 895|as mansion
     959 The Merchants' Chamber|5 room|river|-|near 960|as council|floor 0|ground river
     960 The Treasury Vault|5 room|place|-|near 959|as vault|floor -1
    895 The River Docks|5 docks|port|-|near 894|as pier|ground sea-1 river
  303 Silberia|3 kingdom|city|land|near 301n|way lake
   642 The Crimson Lakeside|4 lakeshore|lake|-
  304 The Fallen Fortress|3 ruin|ruin|-|near 301e 16w 305n|ground wall
  305 Vostrel|3 settlement|city|village|near 16w 304s 308e 309e|ground town2 wall
   643 The Muster Grounds|4 spot|camp|-|near 644 645|as yard
   644 The Frontier Command|4 spot|castle|-|near 643|as castle
   645 The Sutlers' Quarter|4 spot|market|-|near 643|as market
  306 Kelvaris|3 settlement|port|village|near 54n 298s|ground town2 sea270
   646 The Imperial Docks|4 spot|port|-|near 647|ground sea-1
   647 The Merchant Quarter|4 spot|city|-|near 646|floor 1|ground sea-1
  307 Forgeholm|3 settlement|city|village|near 298w 302e|ground town2
   648 The Arms Works|4 spot|shop|-|near 649|as forge
   649 The Workers' Rows|4 spot|city|-|near 648|as row
  308 The Tamers' Ranges|3 ranges|place|-|near 305w
  309 The Imperial Highway|3 road|road|wild|near 298e 305w|ground river
   650 The Relay Station|4 waystation|inn|-|as inn
   651 The Namrium Bridge|4 bridge|road|-|near 301|as bridge|ground river
  310 The East Gate Road|3 road|road|wild|near 108w 298e|ground hill
   652 The Border Checkpoint|4 waystation|road|-
 51 The Barren Lands|2 region|nation|land|near 23e 28e 55|aka Barren Lands|ground sand
  311 Damargania|3 holy ground|village|village|near 312 316|ground sand
   653 The Heaven Tower|4 tower|tower|house|near 654 0|as tower|ground sand
    896 The Tower Gate|5 room|tower|-|near 899|as hall|floor 0
    897 The Throne Room|5 room|tower|-|near 899 898|as throne|floor 1
    898 The Seal Chamber|5 room|place|-|near 897|as altar|floor -1
    899 The Giants' Halls|5 room|tower|-|near 896 897|as living|floor 2
   654 The Giants' Hearth|4 settlement|camp|-|near 653|as camp
  312 The Desert of Death|3 desert|desert|-|near 142e 311 313 314 315|ground sand
  313 The Ruins of Soma|3 ruin|ruin|-|near 312 317|ground sand
  314 The Ruins of Night Rose|3 ruin|ruin|-|near 312|ground sand
  315 The Bone Oasis|3 oasis|lake|-|near 312|ground sand
  316 The Giants' Quarry|3 quarry|mine|-|near 311
  317 The Sand-Buried Gate|3 ruin|ruin|-|near 313|ground sand
 52 The Ice Continent|2 region|nation|land|near 54s 335s|ground sea-1 snow
  318 The Frost Palace|3 palace|castle|house|near 319|ground snow
   655 The Throne Hall|4 room|place|-|near 656 658|as throne|floor 0
   656 The Frozen Gallery|4 room|castle|-|near 655 657|as parlor|floor 1|ground snow
   657 The Daemon Barracks|4 room|castle|-|near 656|as beds|floor 0
   658 The White Ice Chamber|4 room|castle|-|near 655|as bed|floor 1
  319 The Frozen Capital|3 ruin|ruin|-|near 318 320ne 322|ground snow
  320 The Shattered Coast|3 coast|place|-|near 319 321
  321 The Glacier Maze|3 glacier|cave|-|near 320
  322 The Ice-Bound Harbor|3 ruin|port|-|near 319|ground sea-1 snow
 53 Golden City of El Dorado|2 nation|nation|land|near 55ne 336ne 337ne|aka El Dorado|ground sea-1 river
  323 Aurelion|3 capital|capital|village|near 324 325 327 333 334|ground town2 hill
   659 The Spiral Palace|4 palace|castle|house|near 660
    900 The Throne Hall|5 room|place|-|near 904 903 902|as throne|floor 1|ground wall
    901 The Training Grounds|5 room|castle|-|near 904|as train|floor 0
    902 The White-and-Gold Suites|5 room|castle|-|near 900|as guest|floor 2
    903 The Circle Hall|5 room|castle|-|near 900|as work|floor -1
    904 The Knights' Hall|5 room|place|-|near 900 901|as dining|floor 0
   660 The Golden Streets|4 streets|city|-|near 659
  324 The Great Volcano|3 volcano|volcano|-|near 323 331 330
  325 The Hell Gate|3 gate|cave|-|near 323 0
  326 The Forest District|3 district|forest|-|near 327s
  327 The Field District|3 district|farm|-|near 323 326n 328s 329w
  328 The Lake District|3 district|lake|-|near 327n|ground canals
  329 The River District|3 district|river|-|near 327e|ground canals river|at 594 1102 37
  330 The Mountain District|3 district|mountain|-|near 324 331 332
  331 The Gold Mines|3 mines|mine|-|near 324 330 332
  332 Goldvein|3 settlement|village|village|near 331 330 334|ground town hill waste
   661 The Assay Office|4 spot|manor|-|near 662|as hall
   662 The Miners' Hall|4 spot|manor|-|near 661|as mansion
  333 Seagate|3 settlement|port|village|near 323 55 334|ground town sea90
   663 The Airship Field|4 spot|camp|-|near 664|as yard|ground sea-1
   664 The Harbor Watch|4 spot|tower|-|near 663|as tower|ground sea-1
  334 The Golden Road|3 road|road|wild|near 323 332 333|ground waste hill
   665 The Ash Wind Gate|4 gate|road|-|as gate
   666 The Miners' Halt|4 waystation|inn|-|as inn
 54 The Northern Sea|2 sea|nation|land|near 17s 50s 19s 21s 22s 23s 52n 126s 306s
  335 The Frostward Isle|3 island|island|-|near 52n 22s|ground sea90
 55 The Southern Ocean|2 sea|nation|land|near 28n 36n 35n 38n 26n 42n 44n 45n 46n 51n 53sw 56 333|ground river
  336 The Southwest Islets|3 islands|island|-|near 42ne 53sw 337s
  337 The Serpent Deeps|3 deep water|place|-|near 336n 53sw
 56 Kingdom of Kaien|2 nation|nation|land|near 43n 55 260|aka Kaien
  338 The Deep City|3 capital|capital|village|near 260|ground town2 isle deep
   667 The Undersea Palace|4 palace|castle|house|near 668 669|as castle|ground deep
    905 The Throne Hall|5 room|place|-|near 906|as throne|floor 0
    906 The Shrine Maiden's Chamber|5 room|temple|-|near 905|as bed|floor 1
   668 The Aqua Dragon's Temple|4 temple|temple|house|near 667|as church|ground deep
    907 The Dragon's Altar|5 room|temple|-|near 908|as altar|floor 0
    908 The Flute Sanctum|5 room|temple|-|near 907|as chapel|floor 0
   669 The Barrier Dome|4 dome|place|-|near 667|as glade
 1 The Daemon Realm|2 realm|nation|wild|near 4 325|level Beyond the World|ground waste rift
  57 The Abyss|3 abyss|cave|-|as pit
 2 The Elemental Realm|2 realm|nation|-|near 0|level Beyond the World
 3 The Heavenly Star Palace|2 realm|castle|estate|near 653|level Beyond the World|ground isle stars
  58 The White Castle|3 castle|castle|house|near 59|as castle
   339 The Throne Hall|4 room|river|-|near 340|as throne|floor 0
   340 The Starlit Gallery|4 room|place|-|near 339|as blank|floor 1
  59 The Flower Fields|3 fields|forest|-|near 58|as garden
 4 The Otherworld|2 realm|nation|wild|near 1 8|level Beyond the World|ground isle stars waste
  60 The Spooky Palace|3 palace|castle|-|near 61|as castle
  61 The Phantom Bases|3 bases|ruin|-|near 60|as ruin
 5 Imaginary Space|2 space|nation|-|level Beyond the World
 6 The Fantasy Library|2 library|nation|-|level Beyond the World
 7 The Mirror World|2 realm|tower|wild|level Beyond the World|way central
  62 The Loup Loupe|3 tower|tower|house|near 63|as tower|later always
   341 The Guardian Floors|4 floors|tower|-|near 342|as train|floor 1
   342 The Horn Empire|4 kingdom|tower|-|near 341|as throne|floor 2
  63 Mad City|3 city|city|village|near 62|as row|ground town2|later always
   343 The Mirror Plaza|4 plaza|market|-|near 344|as market
   344 The Mads' Quarter|4 quarter|city|-|near 343|as row
 8 The Homeworld of Hazy Style|2 world|nation|land|near 4|level Beyond the World
  64 Great Japan Conquering Empire|3 empire|place|-|near 68w
  65 United States of Azalea|3 republic|place|-|near 68n
  66 Great Roziam Dynasty|3 dynasty|place|-|near 68s|ground snow
  67 Holy Arcia Empire|3 empire|place|-|near 68e
  68 Rival Chiefs Republic of China|3 republic|place|-|near 64e 65s 66n 67w
 9 The Dwelling of the Elementals|2 labyrinth|castle|house|near 729 578 0|level Small World|ground deep
  69 The Labyrinth Halls|3 halls|place|-|near 70 72|as cor|floor 0|ground wall
  70 The Golem Hall|3 hall|place|-|near 69 71|as train|floor 0
  71 The Spirit Chamber|3 chamber|place|-|near 70|as altar|floor -1
  72 The Fairy's Rooms|3 rooms|place|-|near 69|as doll|floor 0
 10 A Free Guild Branch|4 site|shop|-|floor 1|any
 11 A Western Holy Church Chapel|4 site|temple|-|any
 12 A Roadside Inn|4 site|inn|-|floor 1|any
 13 A Goblin Village|3 site|village|-|any
 14 A Farming Village|3 site|village|-|any
 15 A Monster Den|3 site|cave|-|any`;
