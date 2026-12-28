
    // ── the world of Mushoku Tensei: its continents, countries, places, mountains and rivers ──
    // Positions only, after the world map of the books; a place with "?" is on no map and stands where the location books hint. How it is read: 018-map-worlds.js.
    const WORLD_MUSHOKU = {
        seed: 1828250249,
        scale: 1,
        rows: 142,
        view: [889, 645, 1640, 1090],
        gap: 17,
        redTone: true,
        // borders that two countries share; "-name" walks one backwards
        lines: {
            ridge: '60 285 172 282 230 262 290 285 340 308 395 328 418 370',
            row: '418 370 450 378 500 385 560 392 584 400 620 420 660 445 727 475 860 480',
            west: '418 370 408 420 432 465 442 520 447 580 442 640',
            low: '442 640 425 690 417 713',
            strait: '417 713 400 800 400 880 500 960 600 1010 700 1040 762 1068',
            south: '442 640 470 616 520 632 600 640 690 640 860 625'
        },
        coast: [
            `
                103 153 103 166 129 184 129 219 136 240 152 264 158 290 158 310 144 351 148 375 164 386 175 420 201 434 221 496 222 525 234 550 258
                558 269 581 296 609 303 660 330 677 334 694 354 697 364 709 389 719 435 723 458 748 454 781 466 790 478 821 526 845 547 901 578 937
                618 948 626 960 644 961 653 972 706 981 785 1034 803 1050 827 1044 858 1065 890 1061 903 1073 930 1073 945 1066 975 1070 994 1062 985
                1052 960 1050 941 1043 922 1043 900 1027 872 1022 833 985 830 966 808 945 805 918 791 898 756 868 738 815 743 754 721 745 727 708 705
                674 705 648 735 613 728 585 737 564 730 554 737 509 727 495 733 460 745 442 765 436 790 404 792 381 812 335 848 304 865 279 871 253
                897 225 921 221 942 206 921 207 860 210 823 239 753 237 730 225 710 193 681 180 687 150 670 150 676 131 642 129 633 143 558 169 540
                166 535 147 496 142 461 163 431 165 419 184 407 183 391 164 354 164 353 146 328 145 327 160 264 163 241 170 213 190 183 183 172 155
            `,
            `
                1058 1062 1088 1049 1104 1050 1130 1040 1156 1030 1192 1004 1213 1001 1217 978 1227 965 1257 969 1276 959 1289 940 1294 915 1317 896
                1353 895 1380 869 1430 862 1453 830 1453 798 1469 785 1472 769 1509 753 1519 705 1555 708 1559 737 1620 791 1612 805 1612 828 1631
                842 1654 876 1645 887 1622 900 1633 925 1636 941 1616 968 1589 970 1590 990 1572 996 1534 1033 1502 1028 1470 1040 1440 1060 1420
                1066 1268 1067 1260 1078 1215 1101 1116 1070 1075 1073
            `,
            `
                1247 194 1254 241 1269 266 1285 275 1298 315 1328 344 1335 378 1352 401 1354 433 1381 505 1413 521 1429 549 1432 582 1465 590 1487
                608 1510 611 1536 636 1553 638 1552 680 1564 688 1594 662 1596 636 1615 631 1630 594 1646 578 1650 502 1664 476 1653 460 1649 412
                1670 380 1665 294 1647 265 1646 251 1669 226 1672 200 1664 197 1629 216 1612 216 1592 191 1572 185 1522 189 1490 180 1455 187 1385
                171 1321 191
            `,
            `
                113 726 112 737 122 747 121 773 98 807 98 850 141 906 148 955 127 962 123 971 138 1004 151 1012 154 1034 175 1068 179 1095 196 1108
                206 1135 298 1169 395 1166 421 1172 484 1163 536 1169 584 1136 610 1128 665 1129 678 1119 703 1122 746 1113 740 1104 712 1103 702
                1090 652 1085 635 1058 568 1063 555 1070 521 1065 473 1020 441 1023 426 1006 351 980 330 956 326 908 295 878 271 811 233 787 224 761
                207 745 164 742 139 722
            `,
            `
                958 195 969 200 1016 178 1059 178 1068 170 1158 175 1192 185 1223 185 1230 172 1220 151 1162 147 1132 128 1080 118 1070 125 1052 123
                1007 135 990 159 960 180
            `
        ],
        isles: `
            12: 280 698; 7: 256 712, 826 1072, 985 1036, 1122 1033, 920 287; 5: 237 733, 768 1096, 1281 157, 1005 958; 6: 294 690, 808 1088, 1062
            1031, 963 276, 1266 160, 1462 640, 1072 916; 11: 790 1078, 882 300, 946 290, 1060 905; 8: 958 1031, 1040 1036, 956 264, 1472 628; 9: 1012
            1040, 1100 1030, 905 296, 957 240; 10: 868 344, 1452 625, 1200 770
        `,
        // the continents, and which of the regions below lie on them
        lands: [
            { name: 'Central Continent', book: /^central continent$/i, label: [590, 268], regions: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], view: [545, 606, 1200, 960] },
            { name: 'Demon Continent', book: /^demon continent/i, label: [1480, 400], regions: [15], view: [1462, 425, 690, 566] },
            { name: 'Millis Continent', book: /^millis continent/i, label: [1330, 960], regions: [13, 14], view: [1350, 893, 690, 428] },
            { name: 'Begaritto Continent', book: /^begaritto continent/i, label: [330, 1050], regions: [16], view: [425, 945, 760, 517] },
            { name: 'Divine Continent', book: /^divine continent/i, label: [1095, 152], regions: [17] },
            { name: 'The Ringus Sea', book: /^the ringus sea/i, label: [1040, 620], regions: [18], sea: true }
        ],
        regions: [
            {
                name: 'Asura Kingdom', book: /^asura kingdom/i, label: [330, 520],
                border: 'ridge   380 745 250 712 60 706',
                places: `
                    Ars|capital|238|456|^ars$; Citadel of Roa|city|327|385; Buena Village|village|309|366|^buena; Wieden|village|300|406;
                    The Fittoa Refugee Camp|camp|346|402|^the fittoa refugee; The Upper Jaw|castle|172|287; The Lower Jaw|castle|417|708
                `,
                wild: `
                    The Fittoa Region|300|345|2; The Donati Region|180|372|2; The King's Region|262|486|2; The Milbots Region|330|590|2|?;
                    The Wishiru Region|370|674|2|?
                `
            },
            {
                name: 'Northern Territories', label: [590, 250], note: 'the snowy north',
                border: 'ridge  980 330 980 60 60 60',
                places: `
                    Frostmarket|village|470|236||?; The Rime Barrows|ruin|566|206||?; Coldhearth|village|172|224||?;
                    Snowpeak Monastery|temple|424|226|^snowpeak|?; The Triumvirate Border Fort|castle|442|268|^the triumvirate border|?;
                    Caerleon|village|404|286||?; Lumen Forest|forest|262|246|^lumen; Wyrm's Whiskers|forest|196|242|^wyrm's|?;
                    Toilberg|city|520|318||?; Onigashima|island|882|300; The Ogre God's Isles|island|946|290|^the ogre god|?;
                    Dragon God's Hole|cave|584|402
                `,
                wild: 'The Frozen Waste|600|170|1|?; Kingdom of Toile|540|346|2|?'
            },
            {
                name: 'Conflict Zone', book: /^the conflict zone/i, label: [590, 520],
                border: 'row -south -west',
                places: `
                    The Frontlines|camp|560|520||?; Gallows Field|ruin|610|545|^gallows|?; Fort Redoubt|castle|520|480||?;
                    The Ashen March|ruin|560|575||?; Coppervale|mine|640|500||?; Hammerhold|city|676|488||?; Refuge Row|village|660|622||?;
                    Widow's Crossing|village|600|600|^widow's|?; Mercenary's Bounty|village|524|556||?; Truce Hollow|village|500|520|^truce|?;
                    Sellsword's Rest|city|486|580|^sellsword|?; Ironpay|village|470|548||?; Dikuto Keep|castle|690|560||?; Brozehal|city|480|460||?;
                    Verdance|city|700|596||?; The Breadfields|farm|704|536||?; Nekrina Hollow|city|570|452||?
                `
            },
            {
                name: 'King Dragon Realm', book: /^the king dragon realm/i, label: [690, 930],
                border: 'low  780 1150 1024 1150 1024 625 860 625 -south',
                places: 'Dragonspire|capital|872|1044; East Port|port|985|1060; The Border Keep|castle|536|664||?',
                wild: 'The Dense Forest Area|520|790|2; The Dragon King Mountain Range|690|900|2'
            },
            {
                name: 'Neris', book: /^duchy of neris/i, label: [262, 184], over: true,
                border: '215 120 318 120 320 192 296 200 262 206 226 198',
                places: 'Gyuranza|city|290|180; Emberforge|mine|262|196||?'
            },
            {
                name: 'Basherant', book: /^duchy of basherant/i, label: [372, 200], over: true,
                border: '318 120 425 120 425 190 398 236 362 224 334 200 320 192',
                places: `
                    Basher|city|384|177|^basher$; Rosenburg|city|364|212; Pipin|city|350|186; Trier Forest|forest|352|208|^trier|?;
                    The Galgua Ruins|ruin|368|226|^the galgua|?; Lake Cucuru|lake|372|198||?; Ilbron Cave|cave|378|216|^ilbron|?;
                    The Arcanum|tower|400|190||?
                `
            },
            {
                name: 'Ranoa', book: /^kingdom of ranoa/i, label: [300, 240], over: true,
                border: '226 198 262 206 296 200 320 192 334 200 362 224 398 236 384 316 340 308 290 285 230 262',
                places: 'Magic City of Sharia|city|325|207|^magic city; Ranoa City|city|303|219; Forest of Hail|forest|330|192||?'
            },
            {
                name: 'Holy Land of Swords', book: /^the holy land of swords/i, label: [150, 175], over: true,
                border: '60 120 172 130 176 188 150 214 60 214',
                places: `The Sword God Dojo|temple|116|161; the Sword God's Keep|castle|136|166||?`
            },
            {
                name: 'Biheiril', book: /^kingdom of biheiril/i, label: [830, 272], over: true,
                border: '788 226 880 190 980 190 980 240 880 310 836 340 800 318 782 280',
                places: 'First City|city|830|281; The Superd Village|village|804|262|^the superd'
            },
            {
                name: 'Bista', book: /^the bista kingdom/i, label: [620, 662], over: true,
                border: '562 641 645 640 646 676 610 700 566 688',
                places: 'Bistaford|city|606|666||?'
            },
            {
                name: 'Shirone', book: /^the shirone kingdom/i, label: [690, 690], over: true,
                border: '645 640 800 632 800 714 654 714 646 676',
                places: 'Latakia|city|690|668'
            },
            {
                name: 'Kikka', book: /^the kikka kingdom/i, label: [700, 752], over: true,
                border: '654 714 800 714 800 790 694 790 666 752',
                places: 'Oilhaven|city|704|745'
            },
            {
                name: 'Sanakia', book: /^the sanakia kingdom/i, label: [730, 832], over: true,
                border: '694 790 800 790 800 884 758 876 716 836',
                places: 'Sanaka|city|727|825'
            },
            {
                name: 'Holy Country of Millis', book: /^the holy country of millis/i, label: [1300, 1000],
                border: '1026 900 1290 860 1360 868 1398 906 1420 946 1452 968 1500 966 1530 976 1562 1008 1600 1040 1600 1150 1026 1150',
                places: `
                    Millishion|capital|1476|996; West Port|port|1068|1062; Pilgrim's Rest|village|1296|1022|^pilgrim's|?;
                    Saint's Ford|village|1398|1003||?; Verdanhollow|farm|1416|1040||?
                `,
                wild: 'The Blue Dragon Mountain Range|1392|918|2'
            },
            {
                name: 'The Great Forest', book: /^the great forest/i, label: [1540, 850],
                border: '1300 850 1360 868 1398 906 1420 946 1452 968 1500 966 1530 976 1562 1008 1600 1040 1800 1000 1800 696 1400 696',
                places: `
                    Zant Port|port|1534|728; Doldia Village|village|1592|816|^doldia; Adoldia Village|village|1580|850|^adoldia|?;
                    The Smugglers' Base|cave|1520|771|^the smugglers; the Dwarf Blacksmith Town|mine|1536|1010|^the dwarf|?;
                    The Deep-Forge|mine|1552|992||?; The Beastmoot|camp|1556|864||?; Thornwatch|castle|1500|792||?;
                    The Weeping Grove|forest|1508|900||?; The Elderwood|forest|1612|880||?
                `,
                wild: 'Hobbit Territory|1470|842|2; Elf Territory|1590|930|2'
            },
            {
                name: 'Demon Continent', book: /^demon continent/i, label: [1480, 400], ground: ['demon', 'demon'],
                border: '1236 100 1800 100 1800 696 1400 696',
                places: `
                    Rikarisu|city|1606|246; Migurd Village|village|1543|207|^migurd; The Petrified Forest|forest|1500|214|^the petrified|?;
                    Fort Necross|castle|1339|302; The Sokasu Caves|cave|1366|330|^the sokasu|?; Kurasuma|port|1256|203; Wind Port|port|1567|656;
                    Draska|village|1630|330||?; Greymarket|market|1304|238||?; Fangmoot|village|1620|420||?; Coingate|village|1578|560||?;
                    The Old Lord's Hall|ruin|1614|492|^the old lord|?; Yhema's Hearth|village|1420|290||?; Slagmouth|mine|1420|420||?;
                    Grimwatch|castle|1484|468||?; The Whisper-Court|tower|1392|236|^the whisper|?; Grask|village|1540|520||?;
                    The Great Bridge|road|1562|420||?
                `,
                wild: `
                    Biegoya Region|1590|222|2; Gaslow Region|1340|326|2; Southern Region|1560|626|2; The Unclaimed Wastes|1520|456|1|?;
                    Babynos Region|1330|214|2|?; Vorga Territory|1632|300|2|?; Ashenfell|1310|254|2|?; The Glasswind Barrens|1450|238|2|?;
                    Grozka's Dominion|1618|390|2|?; Nel-Vash Territory|1370|372|2|?; Ozzgar's March|1580|586|2|?; The Widowed Waste|1614|466|2|?;
                    Yhema Territory|1430|262|2|?; Duruk's Pits|1408|396|2|?; The Silent Span|1452|530|2|?; Skarn's Hold|1466|440|2|?;
                    Vhalzek Territory|1396|206|2|?; The Ossuary Flats|1500|570|2|?; The Emberwastes|1530|318|2|?; Molhaar Territory|1400|470|2|?;
                    The Screaming Dunes|1610|540|2|?
                `
            },
            {
                name: 'Begaritto Continent', book: /^begaritto continent/i, label: [330, 1050], ground: ['dune', 'dune'],
                border: '0 706 250 712 380 745 strait 762 1300 0 1300',
                places: `
                    Maze City of Rapan|city|520|1108|^maze city; The Teleportation Labyrinth|cave|506|1086|^the teleportation;
                    Bazar|village|519|1138|^bazar$; Glassreach|city|152|826||?; Kiln Town|village|188|846|^kiln|?; Duneport|port|212|764||?;
                    Ashport|port|690|1106||?; The Sunspire Depths|cave|256|890|^the sunspire|?; Mirage Wells|village|336|1080|^mirage|?;
                    The Shattered Spire|ruin|390|1034|^the shattered|?; Scrivener's Rest|village|420|1110|^scrivener|?;
                    The Weeping Labyrinth|cave|360|1130|^the weeping lab|?; The Bonecrawl|cave|190|1040||?;
                    The Sunken Bazaar|market|270|1130|^the sunken|?; The Collapsed Ziggurat|ruin|240|836|^the collapsed|?;
                    The Mirrored Vault|cave|166|786|^the mirrored|?; Saltcrust|village|150|976||?; The Caravanserai|inn|466|1118||?;
                    The Endless Stair|cave|308|990|^the endless|?; The Boneyard Oasis|lake|596|1096|^the boneyard|?
                `,
                wild: 'The Glass Sea|300|1100|1|?; The Desert Crossing|440|1070|2|?'
            },
            {
                name: 'Divine Continent', book: /^divine continent/i, label: [1095, 152], ground: ['cliff', 'cliff'],
                border: '940 60 1236 60 1236 215 940 215',
                places: `
                    Skyhold|castle|1096|146||?; The Windward Aerie|village|1160|162|^the windward|?;
                    The Nether King's Labyrinth|cave|1204|170|^the nether|?; The Cliff Shrine|temple|1030|156||?; The Cliff-Ladders|road|978|186
                `
            },
            {
                name: 'The Ringus Sea', book: /^the ringus sea/i, label: [1040, 620], sea: true,
                border: '3000 3000 3001 3000 3001 3001',
                places: `
                    Devil's Cave|cave|1090|500|^devil's|?; Coralhome|city|1010|400||?; The Tidewatch Shoals|port|1200|560|^the tidewatch|?;
                    Freeport|port|1060|905||?; Gullhaven|port|1200|770||?; The Kelp Reaches|forest|900|560|^the kelp|?;
                    Stormwall Reef|ruin|1140|300|^stormwall|?; The Drowned Spire|tower|960|720|^the drowned|?;
                    The Corsair Anchorage|port|1130|840|^the corsair|?; Deepmarket|market|1080|680||?; Shellgate|castle|1200|420||?;
                    Beaconrock|tower|1005|958||?; Old Tethys|ruin|890|430||?; the Demon God Labyrinth|cave|1290|620|^the demon god lab|?
                `
            }
        ],
        // names that have no one spot: they are in the card's list, not on the map
        skip: /canopy-ways|succession|\b(event|route)\b| (kingdom|empire|triumvirate|country)$|^kingdom of|^the reconstruction$/i,
        // for a place that the book keeps on a continent, or in a small country that is not drawn: the region it stands in (-1: none)
        home: (name, level, above) => {
            if (above === 'central continent') return /northern/i.test(level) || /ogre god|dragon god's hole/i.test(name) ? 1 : /southern/i.test(level) ? 3 : -1;
            if (above === 'millis continent') return /smuggler|zant/i.test(name) ? 14 : 13;
            if (/pirate isles|demon god labyrinth/.test(above)) return 18;
            return /^(dikuto kingdom|broze empire|gardenia kingdom|nekrina kingdom)$/.test(above) ? 2 : -1;
        },
        rock: `
            21*1.25: 200 246 240 272 292 286 342 312 392 328; 19*1.25: 416 366 404 420 432 466 442 520 446 580 440 628; 17: 452 378 500 386 560 396,
            600 806 612 850 656 862; 26*1.3: 584 372; 21*1.2: 610 412 650 436 712 470, 1376 888 1390 926 1424 958; 24*1.35: 402 190 404 240; 14*0.8:
            505 262, 516 330; 22*1.15: 772 274 752 340; 23*1.2: 580 712 580 768; 21*1.15: 706 880 716 916 760 940 796 984; 26*1.2: 1500 288 1556 300
            1546 334; 25*1.2: 1392 376 1430 392 1466 430; 24*1.15: 1430 456 1484 470 1440 496; 12*0.7: 1540 380; 18*1.1: 186 942 214 912 262 908 292
            936 294 990 266 1024 204 1008 178 980, 1520 976 1562 1006; 15*0.9: 470 1078 506 1086; 13*1.5: 980 186 1030 170 1070 164 1160 168 1222 178
        `,
        wood: `
            26*1.4: 500 762 540 784; 20*1.3: 520 822 560 880 600 920 660 944 720 972 770 1012; 22*0.8: 640 222 690 180 700 290; 18*0.7: 560 240 600
            300; 16*0.8: 462 292 480 330, 382 560 360 620; 18*0.9: 672 330 744 380; 15*1.1: 786 222 800 300; 14*1.4: 262 248; 12*1.2: 194 240;
            14*0.7: 270 420, 500 700 480 670; 16*0.7: 330 470 300 520; 12*0.6: 276 600; 13*0.7: 680 780 660 810, 1410 230 1390 310; 24*1.4: 1490 772
            1540 780 1590 800; 28*1.5: 1470 826 1530 840 1600 850, 1446 890 1520 890 1600 890; 22*1.3: 1480 934 1550 938 1604 930; 15*0.9: 1262 990
            1290 972; 11*0.8: 1420 1004; 14*0.8: 1330 926, 1570 412 1580 500 1540 560; 18: 238 1058 270 1100; 15: 570 1098 606 1088; 12*0.7: 1630
            480; 13: 1500 212; 6*1.3: 352 208, 332 192
        `,
        red: '52*1.1: 520 520 600 520 650 560 560 580 660 510 500 570; 30*0.8: 680 580',
        snow: `
            52: 140 170 200 200 280 190 380 180 470 200 560 200 660 190 720 220 780 260; 52*0.95: 500 300 600 290 690 290; 34*0.8: 300 250 420 270;
            16*0.9: 860 222 920 212
        `,
        lake: '27: 232 966; 20: 1486 346; 15: 1506 372; 13: 1334 990; 14: 1352 982; 12: 1258 1048; 9: 1276 1038; 6: 1476 1008',
        isle: '9: 232 966',
        rivers: [
            '1476 1010 1450 1016 1424 1024 1404 1042 1408 1062',
            '1424 1024 1360 1036 1310 1048 1270 1050',
            '290 300 286 340 300 372 282 420 262 450 236 470 216 488',
            '584 420 610 480 622 560 612 640 606 668 650 690 700 700 724 712',
            '500 400 490 460 476 520 470 590 480 650 470 720 452 752',
            '720 330 756 390 780 410',
            '1506 380 1520 430 1550 470 1600 510 1652 520',
            '1486 340 1440 320 1380 340 1326 340',
            '1540 900 1580 880 1650 880'
        ],
        lanes: ['Wind Port|1572 684 1566 704 1548 712|Zant Port', 'East Port|1000 1074 1026 1082 1050 1076|West Port'],
        roads: `
            Ars>The Lower Jaw; The Lower Jaw>The Border Keep; The Border Keep>Bistaford; Bistaford>Latakia; Bistaford>Oilhaven; Oilhaven>Sanaka;
            Sanaka>Dragonspire; Dragonspire>East Port; Ars>Citadel of Roa; Citadel of Roa>Buena Village; Citadel of Roa>Wieden; Wieden>Ars;
            Citadel of Roa>The Fittoa Refugee Camp; Citadel of Roa>The Upper Jaw; The Upper Jaw>Coldhearth; Coldhearth>The Sword God Dojo;
            The Upper Jaw>Wyrm's Whiskers; Wyrm's Whiskers>Ranoa City; Ranoa City>Magic City of Sharia; Magic City of Sharia>Gyuranza;
            Gyuranza>Emberforge; Magic City of Sharia>Pipin; Magic City of Sharia>Rosenburg; Pipin>Basher; Rosenburg>Basher;
            Rosenburg>The Triumvirate Border Fort; The Triumvirate Border Fort>Frostmarket; Frostmarket>Toilberg; Frostmarket>The Rime Barrows;
            Rosenburg>Caerleon; Toilberg>First City; First City>The Superd Village; Brozehal>Fort Redoubt; Fort Redoubt>Truce Hollow;
            Truce Hollow>Mercenary's Bounty; Mercenary's Bounty>Sellsword's Rest; The Frontlines>Gallows Field; Fort Redoubt>The Frontlines;
            Coppervale>Hammerhold; The Frontlines>Coppervale; Widow's Crossing>Refuge Row; Gallows Field>Widow's Crossing; Verdance>Refuge Row;
            Verdance>The Breadfields; Refuge Row>Latakia; Sellsword's Rest>The Border Keep; Dikuto Keep>The Breadfields;
            Zant Port>The Smugglers' Base; Zant Port>Thornwatch; Thornwatch>The Weeping Grove; The Weeping Grove>Millishion;
            Thornwatch>Doldia Village; Doldia Village>Adoldia Village; Millishion>Saint's Ford; Saint's Ford>Pilgrim's Rest;
            Pilgrim's Rest>West Port; Millishion>Verdanhollow; Millishion>the Dwarf Blacksmith Town; Migurd Village>Rikarisu; Rikarisu>Draska;
            Draska>Fangmoot; Fangmoot>The Great Bridge; The Great Bridge>Grask; Grask>Coingate; Coingate>Wind Port; Kurasuma>Greymarket;
            Greymarket>Fort Necross; Bazar>Maze City of Rapan; Maze City of Rapan>The Teleportation Labyrinth; Maze City of Rapan>The Caravanserai;
            The Caravanserai>Scrivener's Rest; Scrivener's Rest>Mirage Wells; Mirage Wells>Saltcrust; Saltcrust>Glassreach; Glassreach>Kiln Town;
            Kiln Town>Duneport; Maze City of Rapan>Ashport
        `
    };
