
    // ── the world of Tensura: its countries, places, mountains and rivers ──
    // Positions only, after the map of the books; a place with "?" is on no map and stands where the location books hint. How it is read: 018-map-worlds.js.
    const WORLD_TENSURA = {
        seed: 1411620317,
        scale: 1,
        rows: 142,
        view: [872, 662, 1740, 1300],
        gap: 13,
        redTone: true,
        full: true,
        // borders that two countries share; "-name" walks one backwards
        lines: {
            off: '3000 3000 3001 3000 3001 3001'
        },
        coast: [
            `
                122 487 155 482 166 506 192 514 220 528 246 565 274 571 300 562 350 580 377 580 400 599 436 588 457 572 473 549 467 497 480 474 500
                457 527 455 546 472 572 472 585 455 575 440 592 430 635 429 657 455 672 500 667 545 682 580 700 600 755 612 787 626 825 621 850 611
                880 616 906 612 928 588 957 540 992 500 992 475 1020 452 1055 442 1085 449 1120 435 1145 412 1175 402 1200 400 1226 412 1235 440 1232
                466 1250 485 1265 500 1262 530 1268 545 1277 532 1302 536 1317 517 1325 475 1312 440 1312 400 1302 370 1272 342 1265 320 1245 302
                1250 285 1265 277 1295 295 1345 295 1397 277 1415 302 1450 325 1500 320 1512 345 1510 360 1522 371 1547 370 1562 345 1557 315 1535
                300 1535 282 1570 275 1600 267 1627 287 1645 312 1642 350 1622 380 1612 406 1595 407 1600 427 1615 435 1642 420 1645 402 1657 410
                1664 440 1660 480 1670 505 1665 545 1670 580 1647 615 1642 642 1655 680 1675 685 1695 720 1710 755 1705 787 1690 794 1660 782 1645
                760 1625 742 1595 742 1587 760 1595 780 1632 815 1642 845 1635 875 1612 900 1600 919 1570 915 1540 897 1515 907 1510 919 1465 929
                1442 920 1420 895 1395 887 1362 875 1377 897 1370 930 1371 960 1365 990 1350 1010 1345 1025 1335 1007 1305 1012 1285 1030 1250 1050
                1232 1065 1220 1085 1192 1112 1190 1150 1155 1185 1132 1227 1122 1225 1117 1195 1127 1145 1130 1130 1142 1110 1112 1080 1105 1050
                1107 1015 1097 985 1102 940 1082 915 1045 912 1035 930 1027 975 1037 1010 1025 1025 1005 1045 965 1052 935 1045 900 1035 877 1027 850
                995 827 950 800 922 777 910 765 910 725 885 680 882 612 880 600 873 595 887 542 900 517 932 507 940 477 922 462 905 420 902 412 892
                385 887 360 862 332 837 310 847 300 865 260 882 240 902 225 895 245 860 265 827 305 825 320 805 310 790 290 785 277 767 257 767 237
                795 237 815 212 825 185 810 165 795 130 787 100 777 78 772 50 748 37 717 38 694 62 692 78 707 100 710 122 722 146 722 167 707 192 705
                205 680 197 663 175 645 130 607 115 600 108 570 107 540 122 527
            `,
            `
                430 262 455 249 487 249 507 230 536 208 542 193 520 180 530 165 545 158 552 172 575 168 600 158 620 156 630 143 645 138 662 148 675
                140 676 122 688 100 690 88 683 74 700 66 715 48 725 28 745 28 778 35 768 55 785 62 800 58 835 54 855 70 880 78 902 84 935 72 958 55
                965 38 988 28 1010 38 1035 48 1052 62 1052 82 1058 95 1053 105 1060 125 1085 130 1102 137 1105 150 1117 165 1100 186 1060 198 1030
                210 1005 228 985 240 960 240 935 252 916 236 890 240 862 234 850 252 845 285 810 296 795 318 775 322 745 340 734 330 758 312 756 295
                725 286 715 268 645 272 625 258 605 254 590 262 555 268 548 278 562 288 558 302 525 304 512 292 510 285 480 282 455 276 432 274
            `,
            `
                225 1130 230 1122 285 1112 307 1109 320 1122 355 1122 385 1110 387 1090 405 1075 435 1072 470 1042 502 1028 545 1040 575 1036 600
                1052 626 1067 637 1070 670 1085 692 1108 700 1128 698 1148 683 1160 685 1177 702 1196 712 1215 765 1226 750 1241 725 1246 700 1266
                680 1276 655 1283 640 1270 612 1264 575 1270 555 1290 530 1299 505 1293 475 1300 467 1294 480 1276 514 1254 517 1230 508 1214 480
                1220 478 1240 465 1245 452 1234 440 1208 410 1198 360 1182 345 1185 325 1172 260 1168 240 1150 226 1142
            `,
            '750 447 760 437 797 439 810 455 840 465 877 497 887 525 877 537 845 541 800 535 765 545 745 530 736 512 747 485'
        ],
        isles: `
            9: 707 523, 602 929, 630 283; 4: 720 479; 5: 532 953, 558 146, 930 60, 962 280; 8: 542 980, 724 302, 905 262; 7: 544 992, 898 60, 952
            264; 6: 872 56, 916 68, 932 292, 946 300; 11: 925 272; 12: 872 1104
        `,
        // one name for the small countries where they are too small for their own
        group: { name: 'The Western Nations', label: [800, 846] },
        regions: [
            {
                name: 'Great Forest of Jura', book: /^great forest of jura/i, label: [1210, 690], free: true, R: 220,
                border: `
                    1042 667 1032 700 1030 740 1032 764 1017 785 1020 810 1027 842 1032 870 1075 856 1120 862 1150 842 1195 822 1250 808 1296 806
                    1302 790 1330 775 1390 745 1415 726 1440 700 1457 650 1455 610 1448 582 1400 575 1320 552 1313 551 1300 580 1270 610 1230 635
                    1180 652 1130 648 1100 642 1075 637
                `,
                places: `
                    Rimuru City|city|1128|757|^rimuru city$; The Sealed Cave|cave|1125|729|^the sealed cave$;
                    The Goblin Village|village|1090|774|^the goblin village$|?; The Kobold Hollow|village|1056|782||?;
                    The Highway Inn Town|inn|1062|744|^the highway inn|?; The Ogre Village|village|1176|776||?; The Spider Hollows|cave|1204|788||?;
                    The Treant Settlement|village|1276|722||?; The Moonlit Glade|forest|1290|742||?; The Sunken Shrine|ruin|1190|738||?;
                    The Foothill Waystation|inn|1150|664|^the foothill|?; The Kusha Pass Station|inn|1058|826|^the kusha pass|?;
                    The Tengu Village|village|1128|824||?; Lake Siss|lake|1231|739
                `,
                wild: `
                    The Eastern Plains|1390|606|1; The Gozu and Mezu Lands|1392|690|2|?; Direwolf Hunting Grounds|1068|764|3|?;
                    The Kusha Mountains|1100|806|1
                `
            },
            {
                name: 'Great Canaat Mountains', book: /^the great canaat/i, label: [1120, 480], free: true, R: 130,
                border: `
                    992 400 1320 380 1325 475 1322 500 1313 551 1280 540 1225 522 1160 520 1100 532 1060 560 1032 596 1020 580 1000 540 990 500
                `,
                places: `The Dragon's Nest|mountain|1162|424; The Canaat High Pass|road|1030|548||?; The Old Dwarf Mine|mine|1050|524||?`,
                wild: 'The Dragon Slopes|1210|466|2|?; The Avalanche Slopes|1108|480|2|?'
            },
            {
                name: 'Dwargon', book: /^armed nation of dwargon/i, label: [1165, 560], R: 150,
                border: `
                    1313 551 1280 540 1225 522 1160 520 1100 532 1060 560 1032 596 1045 615 1075 637 1100 642 1130 648 1180 652 1230 635 1270 610
                    1300 580
                `,
                places: `
                    Central|capital|1168|606|^central$|?; East|city|1262|574|^east$|?; West|city|1082|598|^west$|?; The Deep Mines|mine|1146|574||?;
                    The Mushroom Caverns|cave|1196|580|^the mushroom|?; The Surface Watchpost|tower|1206|548||?
                `
            },
            {
                name: 'Falmuth', book: /^kingdom of falmuth/i, label: [985, 600], R: 130,
                border: `
                    948 562 960 480 990 500 1000 540 1020 580 1045 615 1075 637 1042 667 1010 675 985 690 975 705 935 695 905 680 888 657 925 650 945
                    620
                `,
                places: `
                    Marris|capital|986|604|^marris$|?; Ashford|village|972|634||?; The Migam Earldom|manor|1020|650|^the migam earldom$|?;
                    The Muller March|castle|982|676|^the muller|?; The Hermann Earldom|manor|948|616|^the hermann|?
                `,
                wild: 'The Falmuth Downs|1012|578|3|?'
            },
            {
                name: 'Siltrosso', book: /^kingdom of siltrosso/i, label: [892, 630], R: 60,
                border: '840 590 850 612 870 637 888 657 925 650 945 620 948 562 960 480 880 560',
                places: 'Shia|capital|886|632|^shia$|?; Kelpwick|port|918|618||?'
            },
            {
                name: 'Blumund', book: /^kingdom of blumund/i, label: [1004, 730], R: 60,
                border: '1042 667 1010 675 985 690 975 705 975 745 985 765 1000 780 1017 785 1032 764 1030 740 1032 700',
                places: `
                    Londo|capital|1000|733|^londo$|?; Millbrook|village|1020|746||?; The Old Silver Mine|mine|1012|766|^the old silver|?;
                    The Blumund Marsh|swamp|988|752||?
                `
            },
            {
                name: 'Englassia', book: /^kingdom of englassia/i, label: [790, 690], R: 190,
                border: `
                    700 600 700 520 840 590 850 612 870 637 888 657 905 680 935 695 925 702 915 735 912 765 885 760 850 764 822 780 792 781 760 782
                    725 787 700 790 635 803 637 785 640 760 655 720 680 690 695 640
                `,
                places: `
                    Lura|capital|812|728|^lura$|?; Northmere|port|790|640||?; Wheatley|village|796|764||?;
                    The Western March Fort|castle|698|662|^the western march|?; The King's Forest|forest|834|750||?
                `
            },
            {
                name: 'Lubelius', book: /^holy empire of lubelius/i, label: [580, 620], R: 190,
                border: '436 590 500 700 560 752 600 775 632 784 635 803 637 785 640 760 655 720 680 690 695 640 700 600 700 380 436 380',
                places: `
                    Lune|capital|636|590|^lune$; The Sacred Mountain|mountain|584|556||?; Night Garden|castle|604|574||?;
                    Saint Aldric's Rest|village|670|612|^saint aldric|?; The Saints' Catacombs|cave|664|640|^the saints' cat|?
                `,
                wild: 'The Wheatlands|640|690|1|?; The Long Wall|524|742|2|?'
            },
            {
                name: 'The Barren Lands', book: /^the barren lands/i, label: [330, 690], free: true, R: 210, ground: ['dune', 'dune'],
                border: '436 590 500 700 560 752 600 775 632 784 635 803 600 830 582 848 588 866 600 876 600 990 20 990 20 440 436 440',
                places: `
                    Damargania|castle|200|730; The Giants' Quarry|mine|254|700||?; The Ruins of Soma|ruin|318|628||?;
                    The Sand-Buried Gate|ruin|268|606|^the sand-buried|?; The Ruins of Night Rose|ruin|436|812|^the ruins of night|?;
                    The Bone Oasis|lake|372|774||?
                `,
                wild: 'The Desert of Death|390|700|1|?'
            },
            {
                name: 'Coleus', book: /^kingdom of coleus/i, label: [618, 846], R: 50, tiny: true,
                border: '635 803 652 818 650 846 640 862 645 890 645 940 600 940 600 876 588 866 582 848 600 830',
                places: `
                    Herbaria|capital|630|836||?; Tamarisk|village|608|844||?; Dune's End|village|606|858||?; The Buried Sanctum|cave|628|870||?
                `,
                wild: 'The Singing Dunes|626|856|3|?'
            },
            {
                name: 'Grada', book: /^kingdom of grada/i, label: [690, 806], R: 50, tiny: true,
                border: '635 803 700 790 725 787 722 806 735 820 690 826 652 818',
                places: 'Gradholm|capital|694|802|^gradholm$|?; Millford|village|710|814||?; The Grada Fens|swamp|670|812||?'
            },
            {
                name: 'Ghastone', book: /^kingdom of ghastone/i, label: [672, 834], R: 50, tiny: true,
                border: '652 818 690 826 692 848 650 846',
                places: 'Greyhold|capital|674|832||?; Stonecross|village|664|842||?'
            },
            {
                name: 'Boruss', book: /^republic of boruss/i, label: [664, 862], R: 50, tiny: true,
                border: '650 846 692 848 684 866 672 872 672 940 645 940 645 890 640 862',
                places: 'Borusk|capital|664|858||?; Cindervale|village|658|874||?'
            },
            {
                name: 'Ballachia', book: /^kingdom of ballachia/i, label: [757, 800], R: 50, tiny: true,
                border: '725 787 760 782 792 781 786 800 790 817 735 820 722 806',
                places: 'Valdrin|capital|752|796||?; Brenmoor|village|758|812||?'
            },
            {
                name: 'Morapha', book: /^kingdom of morapha/i, label: [718, 834], R: 50, tiny: true,
                border: '690 826 735 820 750 846 692 848',
                places: 'Moraph|capital|718|832|^moraph$|?; Kneelstone|village|722|844||?'
            },
            {
                name: 'Zamund', book: /^republic of zamund/i, label: [700, 868], R: 50, tiny: true,
                border: '692 848 750 846 728 866 706 880 706 940 672 940 672 872 684 866',
                places: 'Zamaren|capital|692|874||?; Grainhold|village|704|858||?'
            },
            {
                name: 'Carnada', book: /^kingdom of carnada/i, label: [790, 832], R: 50, tiny: true,
                border: '735 820 790 817 836 822 832 838 790 846 750 846',
                places: 'Carnel|capital|782|830|^carnel$|?; Fleecebury|village|808|834||?'
            },
            {
                name: 'Laquia', book: /^duchy of laquia/i, label: [822, 802], R: 50, tiny: true,
                border: '792 781 822 780 850 764 885 760 893 800 845 810 836 822 790 817 786 800',
                places: 'The Great Western Lake|lake|862|779; Laquine|capital|836|806||?; Willowmere|village|868|803||?'
            },
            {
                name: 'Guratol', book: /^town of guratol/i, label: [868, 818], R: 50, tiny: true,
                border: '836 822 845 810 893 800 905 812 885 828 850 834 832 838',
                places: 'Guratol Town Hall|market|868|819||?'
            },
            {
                name: 'Larbach', book: /^kingdom of larbach/i, label: [945, 750], R: 60, tiny: true,
                border: '893 800 885 760 912 765 915 735 925 702 935 695 975 705 975 745 985 765 972 790 930 800 905 812',
                places: 'Larburg|capital|946|744|^larburg$|?; Hopsworth|village|950|766||?'
            },
            {
                name: 'Rostia', book: /^kingdom of rostia/i, label: [752, 866], R: 50, tiny: true,
                border: '750 846 790 846 772 868 752 886 735 900 735 940 706 940 706 880 728 866',
                places: 'Rosthaven|port|724|876||?; Saltby|village|744|878||?'
            },
            {
                name: 'Malbarath', book: /^kingdom of malbarath/i, label: [818, 852], R: 50, tiny: true,
                border: '790 846 832 838 850 834 868 832 860 848 836 860 800 872 772 868',
                places: 'Malbareth|capital|822|850||?; Elderwick|village|798|857||?'
            },
            {
                name: 'Doran', book: /^general kingdom of doran/i, label: [925, 818], R: 50, tiny: true,
                border: '905 812 930 800 972 790 962 815 945 836 922 842 900 846 880 842 885 828',
                places: 'Doranmark|capital|926|816||?; Hardstead|village|922|834||?; The Eastern Watchfort|castle|956|808|^the eastern watch|?'
            },
            {
                name: 'Filtwood', book: /^kingdom of filtwood/i, label: [997, 806], R: 50, tiny: true,
                border: '985 765 1000 780 1017 785 1020 810 1027 842 988 838 962 815 972 790',
                places: 'Ashenbough|capital|1000|800||?; Fernhollow|village|1004|818||?; The Witchwood|forest|980|812||?'
            },
            {
                name: 'Spiru', book: /^kingdom of spiru/i, label: [882, 850], R: 50, tiny: true,
                border: `
                    772 868 800 872 836 860 860 848 868 832 885 828 880 842 900 846 922 842 908 856 870 867 838 877 800 890 775 902 757 914 757 960
                    735 960 735 900 752 886
                `,
                places: 'Spirun|capital|886|848|^spirun$|?; Saffron Wells|village|876|861||?'
            },
            {
                name: 'Malukshure', book: /^kingdom of malukshure/i, label: [880, 868], R: 50, tiny: true,
                border: `
                    908 856 922 842 945 836 962 815 988 838 970 848 975 862 930 862 900 866 838 888 786 916 778 960 757 960 757 914 775 902 800 890
                    838 877 870 867
                `,
                places: 'Sainte-Malukshure|capital|794|898|^sainte|?; The Magic Tower|tower|824|886||?; Brinehaven|port|772|908||?'
            },
            {
                name: 'Raja', book: /^kingdom of raja/i, label: [1002, 854], R: 50, tiny: true,
                border: '988 838 1027 842 1032 870 1032 878 1010 870 975 862 970 848',
                places: 'Varunel|capital|1006|854||?; Mistfall|village|990|850||?'
            },
            {
                name: 'Sarion', book: /^sorcerous dynasty of sarion/i, label: [930, 960], R: 190,
                border: `
                    778 960 786 916 838 888 900 866 930 862 975 862 1010 870 1032 878 1036 925 1060 930 1060 1010 1010 1010 985 1007 955 1015 945
                    1030 920 1100 778 1100
                `,
                places: `
                    Elmine Sarion|capital|942|940|^elmine; Lorimel|city|934|910|^kingdom of lorivane|?; Valdessa|city|958|884|^kingdom of valdessa|?;
                    Caelith|city|878|910|^kingdom of caelith|?; Ninaveth|city|1002|892|^kingdom of ninaveth|?;
                    Orinvale|city|1012|922|^kingdom of orinvale|?; Grimwald|manor|976|948|^kingdom of grimwald|?;
                    Quellaine|city|1006|962|^kingdom of quellaine|?; Sylmira|city|898|944|^kingdom of sylmira|?;
                    Teshwyn|city|856|948|^kingdom of teshwyn|?; Rhosmere|city|872|988|^kingdom of rhosmere|?;
                    Aelvarre|city|934|978|^kingdom of aelvarre|?; Myrthal|city|922|1012|^kingdom of myrthal|?;
                    Eshtaril|port|1010|992|^kingdom of eshtaril|?; The Resort Island|island|872|1104||?
                `,
                wild: 'The Horse Plains|1022|946|3|?'
            },
            {
                name: 'Ulgracia', book: /^republic of ulgracia/i, label: [988, 1032], R: 60,
                border: '1060 1010 1010 1010 985 1007 955 1015 945 1030 920 1100 1060 1100',
                places: 'Galut|capital|992|1034||?; Sprigwell|village|990|1018||?; Ulg Nature Park|forest|966|1034|^ulg nature|?'
            },
            {
                name: 'Angelus', book: /^heavenly nation of angelus/i, label: [1078, 886], R: 60,
                border: '1032 870 1075 856 1120 862 1128 886 1110 893 1087 907 1082 915 1070 940 1060 930 1036 925 1032 878',
                places: 'Seraphel|capital|1080|876||?; Featherfall|village|1072|896||?'
            },
            {
                name: 'Orbic', book: /^orc kingdom of orbic/i, label: [1215, 838], R: 90, ground: ['demon', 'demon'],
                border: '1120 862 1150 842 1195 822 1250 808 1296 806 1297 826 1240 847 1190 863 1150 875 1128 886',
                places: `
                    Orvak|capital|1214|836||?; Mudwallow|village|1200|850||?; The Rift Scar|cave|1262|826||?;
                    The Old Brewhouse Ruins|ruin|1172|852|^the old brewhouse|?
                `,
                wild: 'The Barren Fields|1240|842|3|?'
            },
            {
                name: 'Fulbrosia', book: /^harpy queendom/i, label: [1180, 990], R: 140,
                border: `
                    1128 886 1150 875 1190 863 1240 900 1265 935 1282 980 1285 1030 1285 1300 1070 1300 1070 940 1082 915 1087 907 1110 893
                `,
                places: `
                    Jia|capital|1152|962|^jia$|?; The Wind Caves|cave|1126|944||?; The Jewel Mines|mine|1166|1000||?;
                    The Peninsula Tip|place|1138|1196|^the peninsula|?
                `
            },
            {
                name: 'Eurazania', book: /^beast kingdom of eurazania/i, label: [1312, 940], R: 130,
                border: `
                    1190 863 1240 847 1297 826 1310 845 1330 862 1362 875 1430 940 1430 1100 1285 1100 1285 1030 1282 980 1265 935 1240 900
                `,
                places: `
                    Laura|capital|1318|930|^laura$|?; Fangridge|village|1282|872||?; The Lion's Rock|mountain|1332|976||?;
                    The Gold Seams|mine|1346|912||?
                `,
                wild: 'Thunder Tiger Plains|1330|1000|2|?; The Plantation Lands|1296|900|3|?'
            },
            {
                name: 'Forgotten Dragon', book: /^the city of the forgotten/i, label: [1500, 860], R: 170,
                border: `
                    1296 806 1302 790 1330 775 1390 745 1415 726 1450 730 1500 745 1550 770 1592 779 1720 830 1720 990 1430 990 1430 940 1362 875
                    1330 862 1310 845 1297 826
                `,
                places: `
                    Dragon's Village|capital|1446|846||?; Scalehold|village|1452|892||?; The Dragon Bones|ruin|1492|890||?;
                    The Offering Lake|lake|1430|822
                `
            },
            {
                name: 'Jistav', book: /^puppet nation of jistav/i, label: [1570, 690], R: 150, ground: ['demon', 'demon'],
                border: `
                    1457 650 1440 700 1415 726 1450 730 1500 745 1550 770 1592 779 1720 830 1800 800 1800 640 1645 615 1610 590 1570 578 1500 578
                    1448 582 1455 610
                `,
                places: `
                    Amrita|capital|1552|676||?; Threadmoor|village|1556|712||?; The Dark Elf Woods|forest|1604|684||?;
                    The Forbidden Land|ruin|1526|650|^the forbidden|?; The Slave Fields|farm|1512|690|^the slave|?
                `
            },
            {
                name: 'The Eastern Empire', book: /^the eastern empire/i, label: [1490, 410], R: 220,
                border: `
                    1322 500 1313 551 1320 552 1400 575 1448 582 1500 578 1570 578 1610 590 1645 615 1800 640 1800 200 1200 200 1240 380 1320 380
                    1325 475
                `,
                places: `
                    Nasca|capital|1470|452|^nasca$|?; Scorching God Mountain|volcano|1418|440|^scorching god;
                    The Ashwater Lake|lake|1500|488|^the ashwater; Kelvaris|port|1458|342||?; Forgeholm|mine|1552|452||?;
                    Namris|city|1398|474|^the namrium province|?; Ulmeria|city|1606|472|^the ulmeria province|?; Silberia|city|1404|520||?;
                    Vostrel|city|1344|506||?; The Fallen Fortress|ruin|1334|537||?
                `,
                wild: `The Tamers' Ranges|1430|540|2|?`
            },
            {
                name: 'The Ice Continent', book: /^the ice continent/i, label: [760, 210], free: true, R: 220, view: [766, 176, 780, 430],
                border: '380 -40 1160 -40 1160 380 380 380',
                places: `
                    The Frost Palace|castle|915|146; The Frozen Capital|ruin|862|172||?; The Shattered Coast|place|892|97||?;
                    The Glacier Maze|cave|966|108||?; The Ice-Bound Harbor|port|838|270|^the ice-bound|?
                `
            },
            {
                name: 'El Dorado', book: /^golden city of el dorado/i, label: [500, 1180], R: 190, view: [505, 1165, 620, 342], ground: ['demon', 'demon'],
                border: '180 1000 560 1010 640 1020 800 1100 820 1400 180 1400',
                places: `
                    Aurelion|capital|548|1096||?; The Great Volcano|volcano|498|1132; The Hell Gate|cave|524|1072||?; Goldvein|mine|632|1212||?;
                    The Gold Mines|mine|586|1176||?; Seagate|port|480|1056||?
                `,
                wild: `
                    The Forest District|596|1062|3|?; The Field District|628|1098|3|?; The Lake District|600|1146|3|?;
                    The Mountain District|650|1186|3|?
                `
            },
            {
                name: 'The Northern Sea', book: /^the northern sea/i, label: [700, 400], free: true, R: 180, sea: true,
                border: '736 380 940 380 920 560 736 560',
                places: 'The Frostward Isle|island|812|490|^the frostward'
            },
            {
                name: 'The Southern Ocean', book: /^the southern ocean/i, label: [740, 1010], free: true, R: 180, sea: true,
                border: '500 940 640 900 640 1010 560 1010',
                places: 'The Southwest Islets|island|602|929',
                wild: 'The Serpent Deeps|652|984|2|?'
            },
            {
                name: 'Kaien', book: /^kingdom of kaien/i, label: [905, 1138], R: 80, sea: true,
                border: '820 1118 960 1118 960 1200 820 1200',
                places: 'The Deep City|city|905|1130||?'
            }
        ],
        // names that have no one spot: they are in the card's list, not on the map
        skip: /\b(road|highway|trail|river|way)s?$/i,
        rock: `
            46*1.35: 1020 560 1050 510 1100 480 1160 450 1210 480 1236 530 1250 580; 42*1.25: 1090 580 1140 540 1200 570 1230 600 1160 610 1100 610;
            34*1.5: 1160 440; 18*1.05: 900 640 930 668 950 690; 24*1.25: 500 500 512 560 520 610 530 660; 17: 452 584 470 612; 18*0.9: 560 560 600
            540; 18: 740 712 790 706 850 722 880 738; 20*1.15: 1020 802 1060 796 1110 806 1160 802; 15*0.8: 1050 850 1110 836; 20*1.05: 950 840 940
            870 920 890; 24*1.2: 1110 920 1130 950 1160 970 1176 1020, 570 1158 610 1176 650 1200 690 1226; 20*0.9: 1190 1000; 28*1.25: 1460 620 1500
            610 1570 600 1610 630 1650 670; 24: 1540 640 1590 650; 26*1.6: 1418 440; 18*0.7: 320 660 370 676, 780 480 830 500; 32*1.25: 600 160 660
            170 700 200 740 220 780 250; 22: 560 210; 32*1.5: 870 120 900 170 930 130 950 180; 22*0.9: 800 80; 26*1.5: 498 1132 530 1136; 9*0.8: 650
            836 676 836, 654 866, 708 838 732 836; 16*0.6: 1470 540
        `,
        wood: `
            30*1.35: 1050 690 1090 700 1140 690 1190 690 1240 680 1290 690; 28*1.25: 1100 740 1160 740 1190 760 1220 780 1260 790; 34*1.55: 1380 640
            1400 670 1360 660 1420 700; 26*1.2: 1300 740 1330 700; 24: 1180 670 1260 650; 22*0.9: 1080 830 1130 850 1180 810; 24*1.35: 870 970 900
            990 960 990 1000 980 990 960, 1530 535 1570 550 1620 552; 20: 880 940 1000 940; 20*1.4: 1180 900 1220 930 1250 960 1260 990; 22*1.35:
            1440 770 1500 776 1550 796; 13*1.2: 460 700 480 740 500 780 512 820; 18*1.2: 410 1130 440 1112 460 1096, 1604 684 1620 700; 18*1.25: 630
            1140 650 1160; 14*1.1: 834 748; 10: 772 796; 12*1.1: 982 812 976 820; 12*1.2: 966 1034; 16: 596 1062; 12*0.7: 1010 700 1000 760; 13*0.6:
            700 720 720 750
        `,
        sand: `
            58*1.05: 330 640 380 690 420 740 360 740 440 800 380 820 460 860; 46*0.5: 280 700 260 620 180 560; 16*0.8: 606 850 620 866; 30*0.8: 570
            1230 610 1220 640 1240
        `,
        bog: '9: 670 812; 8: 988 754; 10*0.5: 1240 700',
        red: '26*0.9: 1200 840 1260 830 1290 820; 40*0.5: 1310 940 1330 980 1290 900; 40*0.7: 1420 470; 40*0.6: 500 1150 540 1160',
        dead: '20*0.7: 1526 650 1560 660; 9*0.9: 1262 826',
        snow: `
            92*1.2: 420 260 500 260 560 210 640 170 700 90 760 60 850 100 900 130 960 70 1020 60 1080 160 1000 200 880 220 780 270 700 240 740 330
            540 290; 34*0.8: 1150 420 1190 440 1130 470; 30*0.35: 800 470 850 510
        `,
        lake: `
            9: 1214 736, 1500 488; 11: 1228 737, 594 1134; 10: 1243 738; 6: 1256 740, 1486 488, 1514 487, 1418 820, 1443 824; 8: 838 779, 890 774,
            1430 822, 580 1130; 12: 850 778, 878 778; 14: 864 779
        `,
        rivers: [
            `
                1264 612 1282 634 1312 650 1324 668 1316 690 1308 706 1332 708 1352 722 1358 742 1330 775 1304 790 1295 812 1310 842 1334 866 1366
                884
            `,
            '1236 730 1252 716 1276 708 1300 704 1318 702',
            '1332 778 1338 800 1370 814 1424 820 1490 826 1522 858 1530 880 1546 904',
            '632 784 636 804 600 830 583 848 590 868 602 884',
            '856 796 846 820 830 852 812 864 832 884 800 900 772 916',
            '594 1130 616 1112 622 1092 600 1080 604 1072 632 1066',
            '606 736 612 756 616 780',
            '552 716 556 736 562 752'
        ],
        lanes: [],
        walls: ['436 590 456 630 480 668 500 700 530 728 560 752 600 775 630 785 634 802 612 822'],
        roads: `
            Rimuru City>The Foothill Waystation=The Dwarven Road; The Foothill Waystation>Central=The Dwarven Road;
            Rimuru City>The Highway Inn Town=The Blumund Highway; The Highway Inn Town>Londo=The Blumund Highway;
            Rimuru City>The Kusha Pass Station=The Sarion Highway; The Kusha Pass Station>Valdessa=The Sarion Highway;
            Valdessa>Elmine Sarion=The Sarion Highway; Rimuru City>The Goblin Village; The Goblin Village>The Kobold Hollow;
            Rimuru City>The Sealed Cave; The Ogre Village>Orvak=The Southern Trail; Orvak>Fangridge=The Southern Trail; Fangridge>Laura;
            Laura>Dragon's Village=The Three Lands Road; Dragon's Village>Amrita=The Three Lands Road; Central>East; Central>West;
            East>Vostrel=The East Gate Road; Vostrel>Silberia=The Imperial Highway; Silberia>Nasca=The Imperial Highway; Nasca>Forgeholm;
            Nasca>Kelvaris; Namris>Nasca; Forgeholm>Ulmeria; West>Marris=The Falmuth Trade Road; Marris>Ashford; Ashford>The Muller March;
            The Muller March>Londo; Londo>Millbrook; Londo>Larburg=The Great West Road; Larburg>Lura=The Great West Road;
            Lura>The Western March Fort=The Pilgrims' Way; The Western March Fort>Saint Aldric's Rest=The Pilgrims' Way;
            Saint Aldric's Rest>Lune=The Pilgrims' Way; Marris>Kelpwick=The North Coast Road; Kelpwick>Shia=The North Coast Road;
            Shia>Northmere=The North Coast Road; Northmere>Lura; Lura>Wheatley=The Council Road; Wheatley>Valdrin=The Council Road;
            Valdrin>Moraph=The Council Road; Moraph>Zamaren=The Council Road; Gradholm>Greyhold=The Stone Road; Greyhold>Borusk=The Stone Road;
            Laquine>Carnel=The Lake Road; Carnel>Rosthaven=The Lake Road; Larburg>Hopsworth=The Brewers' Road;
            Hopsworth>Guratol Town Hall=The Brewers' Road; Guratol Town Hall>Malbareth=The Brewers' Road; Doranmark>Spirun=The Spice Road;
            Spirun>Sainte-Malukshure=The Spice Road; Londo>Ashenbough=The Forest Edge Road; Ashenbough>Varunel=The Forest Edge Road;
            Lune>Herbaria=The Long Wall Road; Elmine Sarion>Grimwald; Eshtaril>Galut=The Spirit Coast Road; Seraphel>Featherfall;
            Aurelion>Seagate=The Golden Road; Aurelion>Goldvein=The Golden Road
        `
    };
