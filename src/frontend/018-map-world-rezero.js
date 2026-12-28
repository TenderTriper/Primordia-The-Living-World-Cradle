
    // ── the world of Re:Zero: where its countries, places, mountains and rivers lie ──
    // Positions only, after the fan map of Witch Cult Translations; the land and every picture are drawn by us. How it is read: 018-map-worlds.js.
    const WORLD_REZERO = {
        seed: 3183984369,
        scale: 0.909,
        view: [905, 505, 1660, 970],
        fall: true,
        // borders that two countries share; "-name" walks one backwards
        lines: {
            gk: '395 128 405 150 470 178 550 203 620 228 700 255 760 274 848 268',
            gl: '848 268 895 278 950 277 1020 267 1090 257 1160 267 1215 267 1275 252 1283 222 1325 188 1350 172',
            kl: '848 268 835 300 825 330 820 360 815 405 808 440 800 470 782 516',
            sw: '112 665 170 672 240 682 290 672 340 640 400 642 455 640 510 612 560 590 620 558 660 545 720 525 782 516',
            se: `
                782 516 830 527 880 550 905 562 940 580 1010 583 1070 580 1130 598 1180 610 1250 613 1310 625 1350 645 1400 652 1450 655 1500 645
                1560 640
            `
        },
        coast: [
            `
                262 205 300 184 322 178 306 166 345 146 400 132 480 130 545 128 610 118 660 107 735 118 790 115 830 85 880 55 940 50 1000 50 1060 36
                1105 40 1160 58 1200 88 1255 112 1292 136 1312 160 1332 182 1375 178 1400 195 1440 215 1500 245 1560 280 1610 315 1652 345 1658 366
                1692 400 1708 445 1700 464 1672 470 1640 460 1602 458 1590 475 1598 515 1582 548 1570 585 1548 610 1550 650 1565 690 1582 720 1588
                765 1612 800 1622 835 1642 870 1640 896 1622 912 1616 936 1570 942 1520 950 1470 965 1400 963 1330 970 1270 975 1225 982 1180 965
                1100 960 1060 938 1040 940 1028 956 970 957 964 925 940 890 900 884 860 900 800 906 760 925 700 935 640 926 600 935 550 950 470 962
                430 960 390 950 330 962 270 955 222 950 226 938 195 925 158 905 170 888 172 862 188 835 186 800 175 770 160 740 135 720 122 690 114
                660 130 630 150 605 165 566 200 556 230 550 262 535 275 510 275 485 262 460 245 430 225 400 210 375 204 345 215 310 225 280 230 240
            `
        ],
        isles: '9: 1478 196; 6: 1504 208; 5: 1492 222; 7: 1530 232',
        regions: [
            {
                name: 'Lugunica', book: /lugu?nica/i, label: [1240, 425], note: 'the kingdom in the east', view: [1264, 408, 925, 555],
                border: 'gl 1500 100 1800 300 1800 640 -se -kl',
                places: `
                    Royal Capital|capital|1081|390; Priestella|port|827|352|^(watergate city of )?priestella$; Flanders|city|1237|484; Picoutatte|city|1154|579; Costuul|city|1101|301;
                    Ganacks|mine|1352|228|^ganac?ks; Mirula|village|1639|419; Guineb|mine|1316|537; Abiate|city|1108|492;
                    Roswaal's Mansion|manor|1209|280; New Roswaal Manor|manor|1089|299|^new roswaal; Arlam Village|village|1212|290|^arlam;
                    The Sanctuary|temple|1273|267; Hanumas|village|1173|308; Warwar|village|1280|304; Miload Mansion|manor|1130|308|^miload;
                    The Misere Estate|manor|956|306|misere; The Trias Estate|manor|993|278|trias; McMahon Manor|manor|1125|458|^mcmahon;
                    Astrea Domain|manor|1218|466; Karsten Domain Estate|manor|984|430|^karsten; The Argyle Estate|manor|947|437|^the argyle;
                    Barielle Domain|manor|912|525; Agante|village|872|510; Ladrima|village|954|543; Coffleton|village|926|551|^coff;
                    Edda's Mill|village|902|549|^edda; Pappelt|village|1411|554; Cramlin|village|1101|403; Fleur|village|1143|370;
                    Millgray|village|1115|361|^mill ?gray; Bonobo|village|1082|346; Flugel's Tree|forest|1224|335;
                    Pleiades Watchtower|tower|1679|442|^pleiades
                `,
                wild: `
                    Lifaus Plains|1215|392|1; Augria Sand Dunes|1640|396|1; Elior Forest|1350|278|1; Gina Mountains|1352|202|2;
                    Castour Field|1475|500|2; Foutour Plains|1022|462|2; Redonas Plateau|930|352|2; Black Serpent Contamination Zone|966|392|3;
                    Aihiya Swamp|1300|616|2; Hyclara Plateau|1252|506|3; Shamrock Valley|1448|576|2; Everlasting Darkness|1420|612|3;
                    Mount Cordor|1156|412|3; Forest of the Elves|1204|494|3; Lost Forest of Kremaldy|1244|286|3; Mathers Domain|1166|330|3;
                    Scattered Islands|1520|205|2
                `
            },
            {
                name: 'Vollachia', book: /vollachia/i, label: [760, 740], note: 'the empire in the south', view: [890, 738, 1470, 823],
                border: 'sw se 1800 640 1800 1100 0 1100 0 665',
                places: `
                    Lupugana|capital|945|649; Garkla|castle|809|546; The Dracroy Domain|manor|637|602|dracroy;
                    The Pendelton Domain|manor|768|671|pendelton; The Benedict Domain|manor|985|607|benedict;
                    The Abellux Domain|manor|1195|655|abellux; Mozotto|village|1385|674; The Godwin Domain|manor|1424|716|godwin;
                    Guaral|city|1379|795; Chaosflame|city|1497|929; Shudrak Village|village|1509|831|^shudra;
                    Graveyard of Nameless Monarchs|ruin|1626|876|nameless monarchs; Faradar|village|1080|870|^faradar$;
                    Insect Cage Tribe Village|village|803|831|^insect cage; The Abyss|cave|813|812; Kunohelemente|village|543|712|^kunohel;
                    Glarasia|city|367|737; Ginunhive|arena|304|757; Mezoreia|city|464|764; Averyk|village|433|799;
                    Missanga Mill|village|194|684|^missanga
                `,
                wild: `
                    Buddheim Jungle|1545|790|1; Western Plains|640|735|1; Kraukraun Grasslands|1290|712|1; Gairahal Tropics|866|600|2;
                    Gariu Heights|488|742|2; Lake Penelope|852|744|3; Lake Violane|300|794|3; Godlait Waterfall|930|905|2;
                    Faradar Savanna|1130|905|3; Forest of Caged Insects|716|806|3; Southern Riverlands|1016|836|3; Mount Gildray|1062|586|3;
                    Mount Palzoa|512|790|3
                `
            },
            {
                name: 'Gusteko', book: /gusteko/i, label: [930, 110], note: 'the holy kingdom in the north', view: [905, 160, 960, 403],
                border: 'gk gl 1400 0 395 -60',
                places: `
                    Glacia|capital|1086|93; Inorandum|city|909|150|^inn?orandum; Drisstay|castle|808|139; Albis|city|891|215;
                    Eternia|city|1303|181|^etern; Zesperga|city|519|151; Kenash Domain|manor|1084|231|^kenash; Orcos Domain|manor|1188|238|^orcos;
                    Leanotte|village|1157|259
                `,
                wild: `
                    Vast Eder Snowfield|985|172|1; Sacred Mountain Pardochia|1140|66|2; Great Silbarell Glacier|930|200|2; Virga Mountains|866|96|2;
                    Mount Kanai|1290|152|3; Tekran Ravine|800|156|3; Brownlands|655|172|2; Jimuna Volcano|498|122|2; Gustekan Highlands|1000|256|3
                `
            },
            {
                name: 'Kararagi', book: /kararagi/i, label: [480, 330], note: 'the city-states in the west', view: [515, 400, 740, 503],
                border: 'gk kl -sw 0 665 0 0 395 -60',
                places: `
                    First City Kyo|capital|530|391|kyo$; Second City Banan|city|376|374|city banan; Third City Ivada|city|780|486|ivada;
                    Fourth City Fusumi|city|654|448|fusumi; Fifth City Outou|city|324|544|outou; Sixth City Azamiki|port|299|225|azamiki;
                    Seventh City Tenmitsu|city|645|249|tenmitsu; Wolf-Humans' Hidden Village|village|598|452|^wolf-humans' hidden
                `,
                wild: `
                    Horohoro Desert|423|556|1; Garagara Sand Steppe|388|246|1; Girall Crimson Dunes|392|170|2; Magolya Plateau|622|474|2;
                    Zarestia's Bed|290|440|2; Cragrell Moving Forest|590|440|3; Banan Grasslands|318|330|2; Dead Plains|500|306|2
                `
            }
        ],
        // names that have no one spot: they are in the card's list, not on the map
        skip: /\b(communities|enclaves|network|settlements|territories|posts|districts|guilds|roads?|highway|camp|sites|dens|river)\b/i,
        rock: `
            25: 760 170 800 130 850 95 920 72 1000 64 1060 58; 44*1.35: 1111 62; 26: 1160 84 1250 130, 775 235, 565 592 640 572 710 562, 395 690 440
            730 510 760 500 790 450 792; 32*1.2: 1296 156; 28*1.1: 1312 208 1350 196 1412 214; 18: 755 262 800 274, 1005 380 1062 374, 215 822 262
            850 222 868; 14: 905 196, 665 412 700 410; 20*1.5: 498 134; 20*0.9: 345 168 470 160, 505 360 555 368, 1190 754 1245 780 1310 800; 34*0.7:
            495 238; 20*0.8: 410 348 440 356, 1500 280 1555 308 1600 324; 28*0.8: 705 348; 20: 660 390 735 398, 750 480 772 476, 1132 402 1148 432,
            1218 638, 735 812 800 816 850 838 905 864, 985 876 1040 872, 1558 872 1545 910; 20*0.7: 335 398, 160 612 212 606, 858 398; 24*1.1: 290
            436; 24: 585 540 660 522 750 512, 150 650 275 660 350 645 430 646 520 612, 1385 610 1430 596 1412 650; 16: 1470 256, 1032 576 1095 582,
            940 628 1010 624; 22*0.7: 900 326; 14*0.7: 932 352, 1040 436, 890 664; 28: 850 474 868 504, 1312 508 1360 512 1360 540; 16*0.8: 832 532
            880 540; 18*0.7: 1095 336, 520 690; 12*0.8: 1132 268 1180 270; 30: 1345 364; 24*0.8: 1500 366 1500 390, 1480 450 1522 462; 16*0.7: 1312
            466, 785 672 830 678, 1320 898 1350 922 1280 948; 14*0.8: 1100 606 1190 594, 430 832 480 858 540 880; 10*0.7: 1078 864; 22: 1478 724 1512
            760
        `,
        wood: `
            30: 665 132; 32: 620 214, 418 460; 22: 890 122 940 100, 768 440, 735 590 790 615, 900 780 905 810, 1230 676 1310 672; 36*1.4: 1110 176
            1150 196; 26: 1052 228, 305 296, 640 800 700 768, 1130 760 1180 790; 20: 962 246, 1160 236 1250 240, 985 296, 1050 300, 762 384, 930 490
            985 490, 615 626; 36*1.6: 1325 256 1385 296; 18: 1190 290, 1240 272, 1132 494 1150 512; 14: 1185 332, 457 356, 520 416, 1012 520, 1400
            460 1440 458, 1510 420, 720 820; 28: 1475 330; 16: 1448 228, 1312 438, 1400 380, 1300 862; 40*1.3: 525 486; 28*1.4: 1540 560 1530 610
            1505 650, 196 706 330 712; 38*1.4: 330 890 440 920; 30*1.4: 1030 724 1000 780 1030 830; 36*1.5: 1520 770 1500 830 1570 850 1565 700; 12:
            545 698, 868 612
        `,
        sand: '34: 350 240 430 238; 46: 370 560 470 545; 38: 1650 380 1640 430',
        bog: '27*1.4: 1282 612 1322 612',
        red: '30: 350 168 500 148; 22: 290 436',
        dead: '18: 966 388',
        snow: '62: 800 210 900 170 1000 160 1100 150 1190 170 1240 200; 34: 800 120 900 85 1100 75 1210 120; 40: 1335 262 1375 292',
        lake: '17: 824 350, 824 376; 27: 300 757, 847 575; 9: 527 375, 1383 241; 10: 852 762; 11: 1498 592; 7: 906 208',
        isle: '13: 304 758',
        rivers: [
            '904 214 893 235 868 270 846 300 828 335',
            `
                822 390 812 410 808 440 800 470 784 500 778 525 774 545 740 560 720 582 737 598 765 610 800 622 832 640 842 664 872 672 878 692 930
                702 985 716 978 740 950 770 958 800 960 832 944 872 938 892
            `,
            '645 242 690 232 745 218 795 228 850 206 888 216',
            `
                802 470 850 453 886 462 890 490 896 512 890 526 925 541 955 549 1000 546 1048 504 1066 520 1084 545 1100 571 1152 578 1184 594
            `,
            '1080 392 1082 418 1126 440 1132 458 1110 490 1118 518 1166 527 1186 541 1240 535 1280 556 1291 590',
            '1284 306 1301 330 1268 366 1283 385 1299 415 1280 470 1287 500 1280 532 1291 590',
            '1346 478 1355 498 1400 514 1480 521 1530 536 1612 560',
            '1480 462 1488 500 1502 527',
            '1166 652 1152 700 1102 730 1070 770 1082 800 1066 830 1080 850 1130 874 1182 880 1196 920 1228 984',
            '1448 718 1410 742 1388 762 1386 815 1330 856 1290 884 1230 900 1204 940',
            '262 206 298 235 268 285 248 320 292 376 332 420 316 480 322 545 300 572 310 602 284 640',
            '256 324 300 335 350 348 380 376 450 402 500 372 527 374',
            '1088 100 1120 128 1165 152 1190 178 1206 200 1260 196 1330 186'
        ],
        roads: `
            Royal Capital>Priestella; Royal Capital>Fleur; Fleur>Millgray; Millgray>Bonobo; Bonobo>Costuul; Costuul>Miload Mansion;
            Miload Mansion>Hanumas; Costuul>New Roswaal Manor; Hanumas>Arlam Village; Arlam Village>Roswaal's Mansion;
            Roswaal's Mansion>The Sanctuary; Hanumas>Warwar; Warwar>Ganacks; Hanumas>Flugel's Tree; Flugel's Tree>Royal Capital;
            Royal Capital>Cramlin; Royal Capital>Karsten Domain Estate; Karsten Domain Estate>The Argyle Estate; The Argyle Estate>Priestella;
            Royal Capital>McMahon Manor; McMahon Manor>Abiate; Abiate>Astrea Domain; Astrea Domain>Flanders; Flanders>Mirula;
            Mirula>Pleiades Watchtower; Flanders>Guineb; Guineb>Pappelt; Flanders>Picoutatte; Abiate>Barielle Domain; Barielle Domain>Ladrima;
            Barielle Domain>Agante; Ladrima>Coffleton; Coffleton>Edda's Mill; The Misere Estate>Priestella; The Misere Estate>The Trias Estate;
            The Trias Estate>Costuul; The Misere Estate>Albis; Leanotte>Costuul; Glacia>Inorandum; Inorandum>Drisstay; Inorandum>Albis;
            Glacia>Orcos Domain; Orcos Domain>Kenash Domain; Kenash Domain>Albis; Glacia>Eternia; Drisstay>Zesperga; Drisstay>Albis;
            Orcos Domain>Leanotte; Zesperga>Sixth City Azamiki; Sixth City Azamiki>Seventh City Tenmitsu; Seventh City Tenmitsu>First City Kyo;
            Seventh City Tenmitsu>Priestella; First City Kyo>Second City Banan; Second City Banan>Sixth City Azamiki;
            Second City Banan>Fifth City Outou; First City Kyo>Fourth City Fusumi; Fourth City Fusumi>Third City Ivada;
            Fifth City Outou>Fourth City Fusumi; First City Kyo>Priestella; Third City Ivada>Priestella; Garkla>Lupugana;
            Lupugana>The Benedict Domain; The Benedict Domain>Picoutatte; Lupugana>The Pendelton Domain; Lupugana>The Abellux Domain;
            The Abellux Domain>Mozotto; Mozotto>The Godwin Domain; The Godwin Domain>Guaral; Guaral>Chaosflame;
            The Dracroy Domain>The Pendelton Domain; The Dracroy Domain>Fourth City Fusumi; The Pendelton Domain>Kunohelemente; Kunohelemente>Averyk;
            Averyk>Mezoreia; Averyk>Glarasia; Glarasia>Ginunhive; Glarasia>Missanga Mill; Averyk>Insect Cage Tribe Village;
            Insect Cage Tribe Village>The Abyss; Insect Cage Tribe Village>The Pendelton Domain; The Abellux Domain>Faradar
        `
    };
