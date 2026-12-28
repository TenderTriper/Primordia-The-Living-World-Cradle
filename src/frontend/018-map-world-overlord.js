
    // ── the New World of Overlord: its countries, places, mountains and rivers ──
    // The west after the map of the books, positions only; what lies beyond it, and every place with "?", stands where the location books hint. How it is read: 018-map-worlds.js.
    const WORLD_OVERLORD = {
        seed: 1132440255,
        scale: 1,
        rows: 142,
        view: [1010, 676, 1700, 1190],
        gap: 15,
        redTone: true,
        full: true,
        coast: [
            `
                470 120 540 85 620 70 700 78 770 100 812 140 822 190 804 240 786 290 780 340 788 390 798 436 816 462 850 452 884 444 930 452 968 462
                1000 455 1040 430 1090 420 1150 404 1210 400 1270 385 1340 380 1410 398 1460 440 1490 500 1502 560 1482 610 1490 660 1530 700 1590
                730 1650 760 1710 810 1740 880 1735 960 1700 1020 1650 1060 1600 1080 1560 1130 1500 1170 1420 1200 1330 1230 1240 1250 1140 1262
                1040 1255 940 1262 840 1250 740 1240 660 1222 610 1194 560 1176 500 1168 430 1150 370 1110 338 1060 326 1000 342 955 384 926 428 912
                444 894 438 878 410 884 370 894 310 898 262 888 230 866 242 842 300 838 350 842 400 834 434 814 400 798 350 800 300 800 262 802 230
                796 220 780 236 758 270 742 310 733 360 735 410 731 440 727 468 726 496 722 520 706 526 684 512 662 494 640 490 610 492 580 494 550
                506 520 505 495 498 470 480 456 440 444 390 430 340 412 300 395 268 366 260 335 272 300 300 275 340 257 390 250 440 248 480 244 530
                260 574 280 598 312 604 350 598 392 590 425 600 446 622 454 650 466 680 474 694 452 696 415 688 375 680 335 662 300 632 272 588 250
                536 232 482 214 450 190 448 155
            `,
            '1545 398 1560 332 1620 310 1690 328 1722 380 1702 442 1640 470 1580 452'
        ],
        isles: '14: 352 580; 9: 372 598; 7: 338 603, 380 690, 1284 1306, 1770 640; 6: 392 578, 420 640; 17: 1250 1298; 5: 1786 660',
        // how much of our own a coast or border is there: such lines get a little less straight (0 where the map of the books has them)
        rough: (x, y) => Math.max(sm(985, 1050, x), sm(905, 980, y), 0.8 * (1 - sm(180, 260, y))),
        regions: [
            {
                name: 'Re-Estize Kingdom', book: /^re-estize kingdom/i, label: [600, 548], R: 210,
                border: `
                    470 462 520 466 560 446 600 436 700 470 694 520 700 560 676 610 690 640 715 655 745 646 762 662 742 700 660 712 620 708 520 706
                    440 700 420 560
                `,
                places: `
                    Royal Capital|capital|554|587|^royal capital re-estize; E-Rantel|city|727|680|^e-rantel$;
                    Carne Village|village|747|653|^carne village$; E-Aseberu|city|536|488; Re-Bouroroor|city|603|517; Re-Uroval|port|679|473;
                    Re-Blumrushur|mine|665|526; E-Reeburu|city|637|593; Re-Robel|port|505|633; E-Pespel|city|609|651; E-Naeurl|port|616|460;
                    Sarnvel Free Harbor|port|528|692|^sarnvel|?; Belvire|manor|588|616||?; Vellwater|village|580|552||?; Lindmere|farm|556|538||?;
                    Brackenhollow|village|718|662||?
                `
            },
            {
                name: 'Baharuth Empire', book: /^baharuth empire/i, label: [880, 530], R: 210,
                border: `
                    748 440 800 400 1000 400 1010 480 1000 560 996 640 1000 700 960 740 900 735 866 750 860 716 830 694 800 712 775 712 768 690 792
                    655 806 625 800 590 770 570 742 560 744 500
                `,
                places: `
                    Arwintar|capital|863|569; Imperial Castrum|castle|779|691; Katzeguard|castle|802|678||?; Ganzarag|mine|930|606||?;
                    Verell Landing|port|958|688|^verell|?
                `
            },
            {
                name: 'Slane Theocracy', book: /^slane theocracy/i, label: [700, 860], R: 210,
                border: `
                    610 745 620 708 660 712 742 700 736 730 752 760 790 778 836 780 850 800 842 850 800 900 770 950 700 965 640 950 590 930 566 900
                    556 850 548 800 545 745
                `,
                places: `
                    Silksuntecks|capital|684|812; Baraja|temple|638|858||?; Abelmark|castle|564|790||?; Kelart's Ward|castle|634|922|^kelart's|?
                `
            },
            {
                name: 'Roble Holy Kingdom', book: /^roble holy kingdom/i, label: [330, 906], R: 150,
                border: '200 700 440 700 450 760 448 816 440 870 446 905 300 905 200 905',
                places: `
                    Hoburns|capital|295|777; Rimun|port|248|789; Prart|city|359|785; Kalinsha|castle|422|774; Loyts|village|390|764||?;
                    Limun|village|430|750||?; Debone|castle|330|866||?; Lighthouse Cape|tower|234|772||?; The Central Fortress|castle|440|796||?;
                    Wallfort Ferrun|castle|436|856||?
                `,
                wild: 'The Great Wall|450|806|3'
            },
            {
                name: 'Argland Council State', book: /^argland council/i, label: [420, 385], R: 160,
                border: '200 460 470 462 520 466 560 446 600 436 606 350 590 290 530 250 470 232 200 232',
                places: 'The Council Seat|capital|430|345||?; Vharodin|city|498|426||?'
            },
            {
                name: 'Draconic Kingdom', book: /^draconic kingdom/i, label: [950, 800], R: 110,
                border: '850 800 836 780 866 750 900 735 960 740 1040 745 1050 805 1040 905 990 910 900 900 842 850',
                places: 'Draconic Royal Capital|capital|930|845|^draconic royal|?; Ashfen|ruin|1012|852||?'
            },
            {
                name: 'Karsanas Alliance', book: /^karsanas/i, label: [1120, 520], R: 130,
                border: '1010 480 1010 380 1236 370 1240 470 1245 590 1180 600 1010 565',
                places: `
                    Oakneis|city|1036|524||?; New Oakneis|city|1050|492||?; Bebard|city|1070|526||?; Greater Ristaran|city|1100|556||?;
                    Karksahnas|city|1096|502||?; Franklin|city|1122|472||?; Veneria|port|1154|440||?; Pepo Alo|city|1188|468||?;
                    Lee|city|1206|502|^lee$|?; Granvitz|castle|1220|536||?; East Gaitsch|city|1176|562||?; West Gaitsch|city|1146|566||?
                `
            },
            {
                name: 'Elf Country', book: /^elf country/i, label: [470, 1060], R: 160,
                border: '300 900 446 900 500 905 540 925 590 930 640 950 650 1000 640 1060 620 1130 600 1240 300 1240',
                places: `
                    Silmavelle|capital|456|1016||?; Crescent Lake|lake|484|1010||?; Thornwatch|castle|588|950||?; Forest of Death|forest|410|1084||?;
                    Aju|village|470|1078||?; Dark Elf Village|village|586|1134|^dark elf village$|?; Three Trees|village|552|1010||?;
                    The Earthen Road|road|520|972||?
                `,
                wild: 'Great Forest of Evasha|420|960|1'
            },
            {
                name: 'Eastern Marches', book: /^the eastern marches/i, label: [1110, 645], free: true, R: 110,
                border: '1000 560 1010 565 1180 600 1245 590 1210 620 1200 690 1230 730 1120 715 1040 720 1040 745 960 740 1000 700 996 640',
                places: `
                    Duskvend|market|1076|632||?; Ashenfell|manor|1116|622|^ashenfell$|?;
                    The Vampire Lord's Demesne|castle|1172|668|^the vampire lord|?; Wyvern Rider Tribes|camp|1030|706|^wyvern rider|?
                `,
                wild: 'Wyvern Rider lands|1030|690|3'
            },
            {
                name: 'Katze Plains', book: /^katze plains/i, label: [795, 740], free: true, R: 60,
                border: '742 700 775 712 800 712 830 694 860 716 866 750 836 780 790 778 752 760 736 730',
                places: `
                    The Free City of Vadis|city|768|716||?; Fort Vessel|castle|750|738||?; The Broken Towers|ruin|790|734||?;
                    The Deep Fog|swamp|812|750||?; The Crater Field|ruin|780|762||?
                `
            },
            {
                name: 'Abelion Hills', book: /^abelion hills/i, label: [498, 800], free: true, R: 80,
                border: '462 726 500 728 545 745 548 800 554 852 510 862 470 885 446 900 440 870 448 816 450 760',
                places: `
                    The Sinkhole Country|cave|500|748|^the sinkhole|?; The Grand King's Camp|camp|474|788|^the grand king|?;
                    The Zern Warrens|cave|490|814|^the zern|?; The Dark Dwarf Trade-Hole|market|522|770|^the dark dwarf trade|?;
                    The Hill-Dwarf Ruins|ruin|530|796|^the hill-dwarf|?; Demiurge's Ranch|camp|512|838||?;
                    The Glider's Crag|mountain|470|850|^the glider|?
                `
            },
            {
                name: 'Great Forest of Tob', book: /^great forest of tob/i, label: [716, 578], free: true, R: 80,
                border: '690 585 706 562 735 577 770 570 800 590 806 625 792 655 768 660 745 646 715 655 690 640 676 610',
                places: `
                    Great Tomb of Nazarick|tomb|777|636|^great tomb of nazarick$|?; The Green Hollow|forest|768|574||?;
                    The Dead Forest of Tob|forest|764|594|^the dead forest|?; Monument of Ruin|castle|742|598||?;
                    The Twin Witches' House|manor|737|616|^the twin witches|?; The Wise King's Range|cave|755|622|^the wise king|?;
                    The Toadman Settlement|village|708|626||?; Lizardman Villages|village|722|654||?; The False Tomb|ruin|698|602||?
                `,
                wild: 'Great Lake|728|636|3'
            },
            {
                name: 'Azerlisia Mountains', book: /^azerlisia mountains/i, label: [742, 408], free: true, R: 110, spill: true,
                border: '690 385 742 385 748 440 744 500 742 560 735 577 706 562 694 520 698 470',
                places: `
                    Feo Jera|capital|728|504; The Great Rift|cave|711|506||?; Feo Teiwaz|ruin|694|512||?; Feo Berkana|castle|702|484||?;
                    Feo Raidho|mine|724|530||?; Land of Molten Magma|cave|724|478|^land of molten|?; The Maze of Death|cave|708|462||?;
                    The Kingsroad Pass|road|716|556|^the kingsroad|?; Mt. Rappaslea|mountain|722|436|^mt\. rappaslea|?;
                    The Sunken Vault of Avarice|cave|734|456|^the sunken vault|?; Hejinmal's Library Nest|cave|712|414|^hejinmal|?
                `,
                wild: 'Dwarf Kingdom|730|520|2'
            },
            {
                name: 'Centaur Plains', book: /^centaur plains/i, label: [1370, 480], free: true, R: 150,
                border: '1236 340 1560 340 1560 600 1300 590 1245 590 1240 470',
                places: 'The Herd-Court|camp|1360|520||?'
            },
            {
                name: 'Troll Kingdom', book: /^troll kingdom/i, label: [1140, 750], R: 80,
                border: '1040 745 1040 720 1120 715 1230 730 1230 785 1200 790 1050 805',
                places: 'Grulmog|capital|1140|768||?'
            },
            {
                name: 'Beastman Country', book: /^beastman country/i, label: [1120, 880], R: 100,
                border: '1050 805 1200 790 1210 880 1200 950 1120 955 1060 950 1040 905',
                places: 'The Harvest-City|castle|1080|848||?; The Silent City|ruin|1142|862||?'
            },
            {
                name: 'Orc Nation', book: /^orc nation/i, label: [1280, 810], R: 90,
                border: '1230 730 1345 740 1350 900 1260 930 1210 880 1200 790 1230 785',
                places: 'Gorhuum|capital|1284|850||?'
            },
            {
                name: 'Minotaur Nation', book: /^great minotaur/i, label: [1430, 862], R: 110,
                border: '1345 740 1500 720 1524 800 1510 900 1350 900',
                places: 'Tauredon|capital|1424|806||?'
            },
            {
                name: 'Beastman Commonwealth', book: /^beastman commonwealth/i, label: [1360, 670], R: 130,
                border: '1210 620 1245 590 1300 590 1440 600 1560 600 1500 720 1345 740 1230 730 1200 690',
                places: 'The Golem Foundry|mine|1330|706||?'
            },
            {
                name: 'Quarantine Zone', book: /^the southeastern quar/i, label: [950, 940], free: true, R: 110, ground: ['cliff', 'cliff'],
                border: '842 850 900 900 990 910 1040 905 1060 950 1070 1020 1000 1040 900 1040 860 1010 810 960 800 900',
                places: `
                    Mount Keitenias|mountain|944|966||?; Seruk No.3|ruin|914|986|^seruk|?; The Inverian Royal Capital|ruin|1004|1002|^the inverian|?
                `,
                wild: 'Inveria|1010|966|2; Aina Miscegenation League|884|970|2'
            },
            {
                name: 'Kaidinias Range', book: /^the kaidinias/i, label: [1000, 1070], free: true, R: 90,
                border: '900 1040 1000 1040 1070 1020 1120 1040 1120 1092 1000 1110 900 1090',
                places: 'The Large Walled City|city|1092|1062|^the large walled|?'
            },
            {
                name: 'Dolor Desert', book: /^dolor desert/i, label: [740, 1020], free: true, R: 130, ground: ['dune', 'dune'],
                border: '650 960 700 965 770 950 810 960 860 1010 900 1040 890 1090 850 1120 760 1140 660 1140 636 1080 650 1010',
                places: `
                    Great Kingdom of the Pabilsag|capital|692|1046|^great kingdom of the pab|?; Slutarn|city|738|1066||?;
                    Shrine of the Clear Light Dragon|temple|800|1078|^shrine of the clear|?; The Tornado Site|desert|724|1104||?;
                    The Hunter's Tomb|ruin|672|1094|^the hunter|?
                `
            },
            {
                name: 'The Wasteland', book: /^the wasteland/i, label: [1160, 1130], free: true, R: 210, ground: ['demon', 'demon'],
                border: `
                    600 1300 640 1140 760 1140 850 1120 890 1090 1000 1110 1120 1092 1120 1040 1070 1020 1060 950 1120 955 1200 950 1260 930 1350 900
                    1510 900 1520 1100 1560 1300
                `,
                places: 'The Bone Roads|ruin|1000|1182||?'
            },
            {
                name: 'Dark-Dwarf Country', book: /^dark-dwarf country/i, label: [528, 895], free: true, R: 50,
                border: '510 862 554 852 566 900 580 930 540 925 500 905 492 880',
                places: 'The Gloamway|cave|532|886||?'
            },
            {
                name: 'Demi-Human Tribes', book: /^demi-human tribes/i, label: [560, 728], free: true, R: 55,
                border: '500 706 620 708 610 745 545 745 500 728',
                places: 'The Orc Settlements|camp|576|726||?'
            },
            {
                name: 'Far Northern Reaches', book: /^the far northern/i, label: [620, 165], free: true, R: 170,
                border: '420 60 860 60 830 385 742 385 690 385 680 330 650 290 600 262 535 241 480 225 420 215',
                places: `
                    The Silver Dragon Temple|temple|650|142|^the silver dragon temple$|?; The Frostfang Peaks|mountain|676|206|^the frostfang|?;
                    The Frostmarch Waystation|inn|690|262||?; The Nameless Cairn|ruin|556|138||?
                `
            },
            {
                name: 'Soba', book: /^soba/i, label: [1640, 900], R: 150,
                border: '1524 690 1600 700 1800 740 1800 1200 1520 1200 1510 900',
                places: 'Tsargrad|capital|1630|950||?'
            },
            {
                name: 'The Ember Court', book: /^the ember court/i, label: [1636, 420], R: 80, ground: ['demon', 'demon'],
                border: '1540 290 1740 290 1740 490 1540 490',
                places: 'The Cinderhold|castle|1636|372||?; The Geothermal Valleys|mountain|1588|398|^the geothermal|?'
            },
            {
                name: 'The Verge', book: /^the verge/i, label: [1640, 640], R: 170, sea: true,
                border: '3000 3000 3001 3000 3001 3001',
                places: 'Sea City|port|1786|700||?; Eryuentiu|city|1250|1300||?'
            },
            {
                name: 'Fresh Water Sea', book: /^fresh water sea/i, label: [380, 540], R: 170, sea: true,
                border: '3000 3100 3001 3100 3001 3101',
                places: 'The Drowned Abbey|ruin|380|690||?; The Heron Isles|island|352|582||?',
                wild: 'Broder Lake|853|812|1|?; Rhynd Sea|640|372|1'
            }
        ],
        // the realm that the story founds: on the map once the story has reached it. The wild lands under it then have the smaller names
        later: {
            name: 'Sorcerer Kingdom', book: /^sorcerer kingdom/i, label: [752, 690], R: 130, view: [742, 660, 330, 200],
            border: `
                690 585 706 562 735 577 770 570 800 590 806 625 792 655 800 690 832 694 860 716 866 750 836 780 790 778 752 760 736 730 712 706 700 684
                706 660 690 640 676 610
            `,
            wild: 'Great Forest of Tob|716|612|2; Katze Plains|800|746|2'
        },
        // names that have no one spot: they are in the card's list, not on the map
        skip: /\b(road|track|route|circuit|ferries)$|^a |^(the hidden village|dark elf villages)$/i,
        rock: `
            26*1.15: 711 450 712 534 720 594; 24*1.1: 712 440 704 390 702 335; 17*0.8: 630 542 596 576; 17*0.7: 782 473 774 519 812 526; 15*0.8: 470
            700 531 701 607 709, 850 678 866 716; 19*0.9: 668 709 622 754; 18*0.8: 896 716 919 776, 508 458 584 435; 16*0.7: 311 420 402 428, 554 800
            562 853, 1060 760 1180 750; 24*0.8: 493 777 486 830; 20*0.8: 520 885, 1200 1130 1300 1160; 24*1.2: 560 212 600 220 668 205 740 214 780
            200; 26*1.1: 560 110 650 140 740 140; 17: 300 330 340 296 400 284 470 276 530 292 566 330; 20*1.2: 900 1062 960 1070 1030 1076 1080 1096;
            17*1.3: 944 966; 25*1.4: 1580 350 1630 362 1690 396; 20*0.7: 1250 770 1320 800; 20*0.9: 1390 770 1460 800 1486 860; 18*0.7: 1560 860 1600
            920, 1690 900 1690 980, 1260 660 1310 640; 18*0.6: 930 1180 1060 1210; 22*0.8: 1420 1000 1470 1040; 12*0.5: 330 852 390 864
        `,
        wood: `
            26*1.4: 683 610, 759 596; 22*1.3: 691 640, 752 634; 13*1.2: 716 664; 20*1.2: 728 606; 12: 520 618, 311 762; 20: 539 671, 607 473, 1590
            840 1660 860; 13: 577 534; 14: 645 633, 812 633, 911 587; 18: 881 640; 26: 600 891; 28: 691 891; 34*1.5: 360 990 420 950 500 950 570 980
            610 1040 580 1110 500 1120 420 1110 370 1050, 440 1030 520 1040 560 1070; 20*0.9: 330 340 400 330 480 330, 1580 1010 1650 1010; 17*0.8:
            440 390 520 380; 14*0.8: 1040 770 1180 775; 20*0.8: 1090 910 1160 920; 22*0.9: 1250 700 1300 680 1400 690 1450 660; 16*0.8: 1250 880 1310
            890; 13*0.8: 1130 480 1140 520, 1030 640 1060 660; 13*0.7: 880 790 960 780; 12*0.8: 548 726 600 726; 14*0.5: 880 960 900 1010
        `,
        sand: '42*0.9: 670 1010 720 1040 780 1050 830 1070 700 1100',
        bog: '34*1.2: 775 736 812 740; 9: 722 650',
        red: '40: 1590 380 1660 390',
        dead: '38*0.75: 880 940 940 985 1010 970 1030 1000; 12*0.9: 1640 366',
        snow: `
            62: 480 160 560 130 640 120 720 130 790 170; 46*0.9: 560 215 650 230 740 230 790 220; 40*0.75: 720 300 730 360; 16*0.7: 712 420 712 470
        `,
        lake: `
            12: 726 634, 1330 440; 21: 853 815; 7: 863 594; 11: 484 1002, 916 716; 9: 492 1010; 15: 929 717; 18: 942 720; 19: 955 722, 968 724; 17:
            981 725; 13: 993 727; 10: 1500 780
        `,
        rivers: [
            '690 494 650 506 606 520 584 545 566 560 548 592 520 600 492 604',
            '690 545 660 560 640 590 612 604 560 596',
            '726 646 735 664 716 690 690 702 650 690 612 680 560 682 524 690',
            '900 480 905 540 928 604 944 650 948 700',
            '863 596 890 620 936 630',
            '1130 460 1130 510 1160 560 1176 600 1160 650 1110 690 1050 714 1004 726',
            '720 790 684 818 640 862 610 900 596 950 560 1000 500 1010',
            '484 1012 470 1060 450 1110 440 1150',
            '1660 850 1630 950 1640 1010 1640 1070',
            '970 736 960 790 930 850 890 850 866 826',
            '1300 560 1330 500 1330 440 1340 380'
        ],
        lanes: ['Hoburns|300 806 316 836|Debone=The Bayspan Ferries'],
        walls: ['452 729 450 758 454 786 448 812 452 844 444 876'],
        roads: `
            E-Aseberu>Royal Capital=The Royal Road; Royal Capital>E-Reeburu=The Royal Road; E-Reeburu>E-Rantel=The Royal Road;
            E-Naeurl>Re-Bouroroor=The North Road; Re-Bouroroor>Vellwater=The North Road; Vellwater>Royal Capital=The North Road; Lindmere>Vellwater;
            E-Rantel>Brackenhollow=The Carne Track; Brackenhollow>Carne Village=The Carne Track; Carne Village>Great Tomb of Nazarick;
            Re-Uroval>E-Naeurl; Re-Uroval>Re-Blumrushur; Re-Blumrushur>E-Reeburu; Royal Capital>Re-Robel; Re-Robel>E-Pespel; E-Pespel>E-Rantel;
            Royal Capital>Belvire; Re-Robel>Sarnvel Free Harbor; Imperial Castrum>Katzeguard; Katzeguard>Arwintar=Imperial Trunk Road;
            Arwintar>Ganzarag=Imperial Trunk Road; Ganzarag>Verell Landing=The Foundry Road; E-Rantel>The Free City of Vadis;
            The Free City of Vadis>Imperial Castrum; Fort Vessel>The Broken Towers=The Katze Crossing; The Broken Towers>Imperial Castrum;
            E-Rantel>Fort Vessel; Silksuntecks>Baraja=The Pilgrim Road; Abelmark>Kelart's Ward=The Marches Road; Baraja>Kelart's Ward;
            Silksuntecks>Abelmark; Silksuntecks>E-Rantel; Hoburns>Rimun; Rimun>Lighthouse Cape; Hoburns>Prart; Prart>Loyts; Loyts>Kalinsha;
            Kalinsha>Limun=The Wall Road; Kalinsha>The Sinkhole Country; The Council Seat>Vharodin=The Council Ways; Vharodin>E-Aseberu;
            Ashfen>Draconic Royal Capital=The Tribute Road; Draconic Royal Capital>Silksuntecks; Oakneis>Bebard=Alliance Circuit;
            Oakneis>New Oakneis; New Oakneis>Bebard; Bebard>Greater Ristaran; Bebard>Karksahnas; Karksahnas>Greater Ristaran; Karksahnas>Franklin;
            Franklin>Veneria; Veneria>Pepo Alo; Pepo Alo>Lee; Lee>Granvitz; Granvitz>East Gaitsch; East Gaitsch>West Gaitsch;
            West Gaitsch>Greater Ristaran; Oakneis>Ganzarag; Ganzarag>Duskvend; Duskvend>Ashenfell=The Duchy Roads;
            Duskvend>The Vampire Lord's Demesne=Eastern Trade Road; Ashenfell>West Gaitsch;
            The Vampire Lord's Demesne>The Golem Foundry=The Long East Road; The Golem Foundry>Tsargrad=The Long East Road;
            The Harvest-City>The Silent City=The Warpaths; The Silent City>Gorhuum; Slutarn>Great Kingdom of the Pabilsag;
            Slutarn>Shrine of the Clear Light Dragon=The Salt Road; The Frostmarch Waystation>The Frostfang Peaks=The Frost Track;
            Feo Jera>The Great Rift=The Rift Road; Feo Jera>Feo Raidho=The Deep Roads; Feo Raidho>The Kingsroad Pass; Aju>Dark Elf Village;
            Silmavelle>Aju; Silmavelle>Thornwatch
        `
    };
