/* Per-class skeletal mesh animation for TowerBound hero art v3. */
(function(w){
"use strict";const d=w.document;if(!d||w.__TB_CLASS_RIGS_V2__)return;w.__TB_CLASS_RIGS_V2__=1;
const W=512,H=512,C=16,R=20,F=1000/30;
const P={
assassin:{src:/image_1-Photoroom\.png/i,b:[["root",null,255,300,255,300,170],["torso","root",255,300,255,145,82],["head","torso",255,145,255,48,48],["leftUpperArm","torso",220,155,170,205,50],["leftForearm","leftUpperArm",170,205,105,270,38],["rightUpperArm","torso",295,155,345,195,52],["rightForearm","rightUpperArm",345,195,375,255,42],["leftHand","leftForearm",105,270,95,282,22],["rightHand","rightForearm",375,255,390,265,22],["leftThigh","root",235,300,215,390,52],["leftShin","leftThigh",215,390,205,485,36],["leftFoot","leftShin",205,485,220,495,22],["rightThigh","root",275,300,295,390,52],["rightShin","rightThigh",295,390,305,485,36],["rightFoot","rightShin",305,485,290,495,22],["coat","torso",255,180,255,440,66],["blade","leftHand",105,270,8,350,18]]},
bishop:{src:/image_2-Photoroom\(1\)\.png/i,b:[[ "root",null,255,315,255,315,180],["torso","root",255,315,255,160,86],["head","torso",255,160,255,72,52],["leftUpperArm","torso",210,165,170,195,54],["leftForearm","leftUpperArm",170,195,166,155,42],["rightUpperArm","torso",300,165,330,205,54],["rightForearm","rightUpperArm",330,205,290,235,42],["leftHand","leftForearm",166,155,166,170,22],["rightHand","rightForearm",290,235,270,245,22],["leftThigh","root",235,315,220,400,54],["leftShin","leftThigh",220,400,220,485,38],["leftFoot","leftShin",220,485,232,495,22],["rightThigh","root",275,315,290,400,54],["rightShin","rightThigh",290,400,290,485,38],["rightFoot","rightShin",290,485,305,495,22],["mantle","torso",255,190,255,465,76],["staff","leftHand",166,155,166,350,22]]},
dragonkin:{src:/image_3-Photoroom\.png/i,b:[["root",null,238,300,238,300,180],["torso","root",238,300,238,155,86],["head","torso",238,155,238,45,62],["leftUpperArm","torso",180,170,145,220,56],["leftForearm","leftUpperArm",145,220,155,285,44],["rightUpperArm","torso",292,170,320,220,56],["rightForearm","rightUpperArm",320,220,345,300,44],["leftHand","leftForearm",155,285,170,300,24],["rightHand","rightForearm",345,300,360,312,24],["leftThigh","root",210,300,185,390,58],["leftShin","leftThigh",185,390,175,475,40],["leftFoot","leftShin",175,475,190,485,22],["rightThigh","root",265,300,290,390,58],["rightShin","rightThigh",290,390,310,475,40],["rightFoot","rightShin",310,475,325,485,22],["tail","root",205,300,55,405,66],["blade","leftHand",155,285,450,220,25]]},
destroyer:{src:/image_4-Photoroom\.png/i,b:[["root",null,255,300,255,300,190],["torso","root",255,300,255,165,112],["head","torso",255,165,255,50,64],["leftUpperArm","torso",175,165,95,205,72],["leftForearm","leftUpperArm",95,205,52,285,62],["rightUpperArm","torso",335,165,415,205,72],["rightForearm","rightUpperArm",415,205,455,285,62],["leftHand","leftForearm",52,285,68,302,30],["rightHand","rightForearm",455,285,440,302,30],["leftThigh","root",220,305,185,395,72],["leftShin","leftThigh",185,395,170,485,48],["leftFoot","leftShin",170,485,190,495,28],["rightThigh","root",290,305,340,395,72],["rightShin","rightThigh",340,395,350,485,48],["rightFoot","rightShin",350,485,370,495,28],["armor","torso",255,205,255,365,86]]},
elemental:{src:/image_5-Photoroom\.png/i,b:[["root",null,255,285,255,285,175],["torso","root",255,285,255,175,88],["head","torso",255,175,255,105,52],["leftUpperArm","torso",205,185,145,145,58],["leftForearm","leftUpperArm",145,145,85,85,46],["rightUpperArm","torso",305,185,365,145,58],["rightForearm","rightUpperArm",365,145,425,85,46],["leftHand","leftForearm",85,85,70,70,24],["rightHand","rightForearm",425,85,440,70,24],["leftThigh","root",235,285,215,385,52],["leftShin","leftThigh",215,385,210,455,36],["leftFoot","leftShin",210,455,225,465,22],["rightThigh","root",275,285,295,385,52],["rightShin","rightThigh",295,385,300,455,36],["rightFoot","rightShin",300,455,285,465,22],["robe","torso",255,205,255,475,74]]},
shaman:{src:/image_6-Photoroom\.png/i,b:[["root",null,255,300,255,300,175],["torso","root",255,300,255,150,90],["head","torso",255,150,255,55,56],["leftUpperArm","torso",205,165,155,225,58],["leftForearm","leftUpperArm",155,225,112,305,48],["rightUpperArm","torso",305,165,355,225,58],["rightForearm","rightUpperArm",355,225,420,305,48],["leftHand","leftForearm",112,305,98,318,24],["rightHand","rightForearm",420,305,435,318,24],["leftThigh","root",225,300,195,395,58],["leftShin","leftThigh",195,395,190,485,40],["leftFoot","leftShin",190,485,205,495,22],["rightThigh","root",285,300,315,395,58],["rightShin","rightThigh",315,395,320,485,40],["rightFoot","rightShin",320,485,305,495,22],["spiritCloak","torso",255,190,255,420,76],["leftMace","leftHand",112,305,30,345,28],["rightMace","rightHand",420,305,485,345,28]]},
duelist:{src:/image_7-Photoroom\.png/i,b:[["root",null,255,300,255,300,170],["torso","root",255,300,255,145,82],["head","torso",255,145,255,48,48],["leftUpperArm","torso",220,155,170,205,50],["leftForearm","leftUpperArm",170,205,105,270,38],["rightUpperArm","torso",295,155,345,195,52],["rightForearm","rightUpperArm",345,195,375,255,42],["leftHand","leftForearm",105,270,95,282,22],["rightHand","rightForearm",375,255,390,265,22],["leftThigh","root",235,300,215,390,52],["leftShin","leftThigh",215,390,205,485,36],["leftFoot","leftShin",205,485,220,495,22],["rightThigh","root",275,300,295,390,52],["rightShin","rightThigh",295,390,305,485,36],["rightFoot","rightShin",305,485,290,495,22],["coat","torso",255,180,255,440,66],["rapier","leftHand",105,270,8,350,18],["shield","rightHand",375,255,455,205,32]]}
};
/* Each landmark was read from its matching 1000x1778 transparent image, on a
   512x512 normalized grid. x and y are independent source-axis fractions*512.
   L/R identify image sides, not anatomical handedness. Boot landmarks anchor
   the lower body; weapon strips/polygons are rigid with the grasping hand. */
const FP={
 "assassin.webp":{classId:"assassin",style:"daggers",root:[240,240],neck:[239,111],head:[229,64],arms:[[191,124,159,192,126,259],[327,119,351,185,351,260]],legs:[[215,258,205,365,196,463,175,478],[270,259,283,373,296,481,290,491]],cloth:[240,148,248,450,68],grips:[["leftHand",126,259,65,317,18],["rightHand",351,260,307,323,16]]},
 "bishop.webp":{classId:"bishop",style:"staff",root:[270,248],neck:[262,128],head:[257,90],arms:[[207,151,167,229,125,200],[346,153,357,223,341,306]],legs:[[245,260,229,370,219,485,196,499],[290,260,292,380,293,489,283,503]],cloth:[265,180,270,464,76],grips:[["leftHand",125,200,124,12,20],["leftHand",125,200,124,500,18],["leftHand",83,47,181,47,24]]},
 "dragonkin.webp":{classId:"dragonkin",style:"blade",root:[258,244],neck:[260,112],head:[263,65],arms:[[199,137,156,214,119,286],[361,138,402,212,405,286]],legs:[[229,264,210,363,191,461,128,484],[292,263,338,365,389,486,397,507]],cloth:[257,169,268,450,68],grips:[["leftHand",119,286,13,485,28],["leftHand",90,257,93,298,23]]},
 "destroyer.webp":{classId:"destroyer",style:"heavy",root:[258,242],neck:[265,106],head:[267,62],arms:[[166,132,105,205,101,278],[345,133,391,201,426,279]],legs:[[224,268,186,362,157,478,130,501],[299,268,352,371,366,467,428,486]],cloth:[259,195,258,337,72],grips:[["leftHand",101,278,69,505,32],["leftHand",48,312,177,312,24]]},
 "elemental.webp":{classId:"elemental",style:"casting",root:[251,234],neck:[245,114],head:[241,60],arms:[[169,132,143,194,101,166],[321,136,343,213,355,282]],legs:[[224,252,205,366,198,477,185,492],[275,253,291,367,306,482,302,496]],cloth:[248,177,252,472,80],grips:[["leftHand",101,166,107,9,24],["leftHand",101,166,112,492,19]]},
 "duelist.webp":{classId:"duelist",style:"shield",root:[265,229],neck:[257,110],head:[253,60],arms:[[219,134,193,201,169,264],[348,128,376,177,328,192]],legs:[[241,251,238,363,229,453,177,472],[281,253,290,363,319,484,304,503]],cloth:[273,171,297,451,68],grips:[["leftHand",169,264,46,486,18],["leftHand",136,276,197,288,18],["rightHand",359,188,359,188,68]]},
 "shaman.webp":{classId:"shaman",style:"ritual",root:[250,231],neck:[255,111],head:[257,76],arms:[[173,134,181,209,211,280],[306,133,335,200,397,201]],legs:[[221,254,214,362,192,474,191,490],[274,254,267,361,285,452,337,467]],cloth:[202,137,208,418,63],grips:[["rightHand",397,201,441,40,29],["rightHand",397,201,366,467,19]]},
 "specializations/assassin-bleed.webp":{classId:"assassin",branch:"bleed",style:"doubleCut",root:[244,241],neck:[245,113],head:[232,65],arms:[[192,121,153,207,110,256],[330,118,355,197,379,265]],legs:[[221,263,208,364,203,467,178,484],[273,263,305,369,304,481,300,502]],cloth:[244,145,250,450,72],grips:[["leftHand",110,256,22,359,30],["leftHand",110,256,59,308,21],["rightHand",379,265,454,398,27],["rightHand",379,265,422,310,23]]}
};
// Additional individually calibrated specialization images.
Object.assign(FP,{
 "specializations/assassin-poison.webp": {
  "classId": "assassin",
  "branch": "poison",
  "style": "daggers",
  "root": [
   235,
   226
  ],
  "neck": [
   242,
   93
  ],
  "head": [
   238,
   58
  ],
  "arms": [
   [
    189,
    122,
    166,
    182,
    121,
    253
   ],
   [
    342,
    120,
    363,
    186,
    378,
    258
   ]
  ],
  "legs": [
   [
    213,
    250,
    195,
    349,
    185,
    470,
    148,
    481
   ],
   [
    264,
    251,
    300,
    355,
    329,
    478,
    323,
    493
   ]
  ],
  "cloth": [
   238,
   134,
   239,
   425,
   72
  ],
  "grips": [
   [
    "leftHand",
    121,
    253,
    26,
    329,
    20
   ],
   [
    "leftHand",
    90,
    265,
    132,
    268,
    16
   ],
   [
    "rightHand",
    378,
    258,
    464,
    336,
    21
   ],
   [
    "rightHand",
    362,
    272,
    406,
    272,
    16
   ]
  ]
 },
 "specializations/assassin-execution.webp": {
  "classId": "assassin",
  "branch": "execution",
  "style": "doubleCut",
  "root": [
   236,
   225
  ],
  "neck": [
   239,
   94
  ],
  "head": [
   238,
   58
  ],
  "arms": [
   [
    184,
    122,
    154,
    183,
    120,
    254
   ],
   [
    338,
    119,
    362,
    182,
    367,
    257
   ]
  ],
  "legs": [
   [
    213,
    251,
    197,
    346,
    190,
    470,
    159,
    481
   ],
   [
    264,
    252,
    297,
    355,
    333,
    477,
    330,
    493
   ]
  ],
  "cloth": [
   238,
   136,
   250,
   426,
   73
  ],
  "grips": [
   [
    "leftHand",
    120,
    254,
    36,
    338,
    22
   ],
   [
    "leftHand",
    87,
    267,
    130,
    270,
    18
   ],
   [
    "rightHand",
    367,
    257,
    301,
    339,
    24
   ],
   [
    "rightHand",
    335,
    278,
    379,
    278,
    17
   ]
  ]
 },
 "specializations/bishop-exorcism.webp": {
  "classId": "bishop",
  "branch": "exorcism",
  "style": "casting",
  "root": [
   245,
   239
  ],
  "neck": [
   255,
   135
  ],
  "head": [
   254,
   105
  ],
  "arms": [
   [
    210,
    156,
    182,
    210,
    126,
    198
   ],
   [
    344,
    151,
    363,
    204,
    407,
    171
   ]
  ],
  "legs": [
   [
    224,
    260,
    209,
    375,
    183,
    481,
    149,
    501
   ],
   [
    278,
    261,
    301,
    384,
    324,
    485,
    324,
    501
   ]
  ],
  "cloth": [
   250,
   172,
   251,
   453,
   82
  ],
  "grips": [
   [
    "leftHand",
    126,
    198,
    128,
    6,
    25
   ],
   [
    "leftHand",
    126,
    198,
    124,
    498,
    18
   ],
   [
    "leftHand",
    67,
    84,
    191,
    84,
    38
   ]
  ]
 },
 "specializations/bishop-healing.webp": {
  "classId": "bishop",
  "branch": "healing",
  "style": "casting",
  "root": [
   247,
   241
  ],
  "neck": [
   253,
   135
  ],
  "head": [
   250,
   104
  ],
  "arms": [
   [
    211,
    157,
    181,
    217,
    123,
    200
   ],
   [
    344,
    151,
    366,
    218,
    429,
    216
   ]
  ],
  "legs": [
   [
    223,
    263,
    211,
    377,
    183,
    479,
    164,
    497
   ],
   [
    278,
    263,
    293,
    384,
    319,
    484,
    317,
    502
   ]
  ],
  "cloth": [
   251,
   173,
   252,
   454,
   80
  ],
  "grips": [
   [
    "leftHand",
    123,
    200,
    125,
    8,
    24
   ],
   [
    "leftHand",
    123,
    200,
    125,
    501,
    18
   ],
   [
    "leftHand",
    62,
    82,
    191,
    82,
    39
   ],
   [
    "rightHand",
    429,
    216,
    425,
    163,
    27
   ]
  ]
 },
 "specializations/bishop-buffs.webp": {
  "classId": "bishop",
  "branch": "buffs",
  "style": "staff",
  "root": [
   246,
   245
  ],
  "neck": [
   251,
   136
  ],
  "head": [
   251,
   104
  ],
  "arms": [
   [
    207,
    160,
    182,
    222,
    128,
    203
   ],
   [
    342,
    156,
    359,
    227,
    339,
    296
   ]
  ],
  "legs": [
   [
    224,
    263,
    219,
    374,
    203,
    481,
    178,
    496
   ],
   [
    275,
    263,
    294,
    383,
    308,
    485,
    308,
    501
   ]
  ],
  "cloth": [
   250,
   175,
   252,
   454,
   78
  ],
  "grips": [
   [
    "leftHand",
    128,
    203,
    127,
    11,
    24
   ],
   [
    "leftHand",
    128,
    203,
    127,
    496,
    18
   ],
   [
    "leftHand",
    64,
    84,
    192,
    84,
    38
   ]
  ]
 },
 "specializations/dragonkin-fire_dragon.webp": {
  "classId": "dragonkin",
  "branch": "fire_dragon",
  "style": "blade",
  "root": [
   255,
   247
  ],
  "neck": [
   273,
   152
  ],
  "head": [
   263,
   112
  ],
  "arms": [
   [
    207,
    171,
    160,
    235,
    130,
    281
   ],
   [
    355,
    169,
    383,
    230,
    392,
    284
   ]
  ],
  "legs": [
   [
    225,
    270,
    209,
    363,
    191,
    459,
    164,
    481
   ],
   [
    289,
    269,
    341,
    367,
    377,
    468,
    386,
    491
   ]
  ],
  "cloth": [
   297,
   170,
   345,
   455,
   74
  ],
  "grips": [
   [
    "leftHand",
    130,
    281,
    28,
    477,
    29
   ],
   [
    "leftHand",
    82,
    303,
    160,
    317,
    21
   ],
   [
    "leftHand",
    119,
    273,
    143,
    261,
    14
   ]
  ]
 },
 "specializations/dragonkin-ice_dragon.webp": {
  "classId": "dragonkin",
  "branch": "ice_dragon",
  "style": "blade",
  "root": [
   247,
   237
  ],
  "neck": [
   265,
   141
  ],
  "head": [
   255,
   102
  ],
  "arms": [
   [
    201,
    160,
    166,
    224,
    127,
    269
   ],
   [
    353,
    157,
    389,
    211,
    438,
    243
   ]
  ],
  "legs": [
   [
    216,
    259,
    202,
    362,
    193,
    462,
    161,
    482
   ],
   [
    282,
    259,
    337,
    361,
    373,
    462,
    390,
    490
   ]
  ],
  "cloth": [
   278,
   152,
   290,
   451,
   68
  ],
  "grips": [
   [
    "leftHand",
    127,
    269,
    34,
    398,
    21
   ],
   [
    "leftHand",
    83,
    290,
    150,
    313,
    19
   ],
   [
    "rightHand",
    438,
    243,
    449,
    45,
    17
   ],
   [
    "rightHand",
    438,
    243,
    421,
    472,
    18
   ],
   [
    "rightHand",
    449,
    77,
    444,
    174,
    34
   ],
   [
    "rightHand",
    431,
    346,
    421,
    463,
    35
   ]
  ]
 },
 "specializations/dragonkin-black_dragon.webp": {
  "classId": "dragonkin",
  "branch": "black_dragon",
  "style": "blade",
  "root": [
   252,
   239
  ],
  "neck": [
   262,
   140
  ],
  "head": [
   254,
   102
  ],
  "arms": [
   [
    203,
    160,
    163,
    224,
    143,
    285
   ],
   [
    356,
    156,
    382,
    218,
    390,
    283
   ]
  ],
  "legs": [
   [
    226,
    260,
    209,
    366,
    191,
    457,
    160,
    482
   ],
   [
    290,
    259,
    337,
    363,
    375,
    465,
    388,
    490
   ]
  ],
  "cloth": [
   275,
   160,
   332,
   449,
   76
  ],
  "grips": [
   [
    "leftHand",
    143,
    285,
    23,
    427,
    15
   ],
   [
    "leftHand",
    143,
    285,
    264,
    224,
    15
   ],
   [
    "leftHand",
    72,
    356,
    24,
    426,
    22
   ]
  ]
 },
 "specializations/destroyer-fists.webp": {
  "classId": "destroyer",
  "branch": "fists",
  "style": "doubleCut",
  "root": [
   267,
   236
  ],
  "neck": [
   267,
   136
  ],
  "head": [
   265,
   99
  ],
  "arms": [
   [
    158,
    164,
    118,
    221,
    90,
    280
   ],
   [
    354,
    165,
    395,
    223,
    430,
    280
   ]
  ],
  "legs": [
   [
    229,
    263,
    205,
    355,
    164,
    459,
    155,
    490
   ],
   [
    302,
    264,
    350,
    357,
    359,
    460,
    405,
    487
   ]
  ],
  "cloth": [
   260,
   162,
   262,
   451,
   69
  ],
  "grips": [
   [
    "leftHand",
    90,
    280,
    113,
    299,
    36
   ],
   [
    "leftHand",
    70,
    263,
    126,
    287,
    28
   ],
   [
    "rightHand",
    430,
    280,
    453,
    298,
    35
   ],
   [
    "rightHand",
    404,
    264,
    457,
    287,
    28
   ]
  ]
 },
 "specializations/destroyer-greatsword.webp": {
  "classId": "destroyer",
  "branch": "greatsword",
  "style": "heavy",
  "root": [
   254,
   239
  ],
  "neck": [
   250,
   137
  ],
  "head": [
   246,
   94
  ],
  "arms": [
   [
    171,
    161,
    194,
    225,
    309,
    244
   ],
   [
    316,
    158,
    357,
    211,
    347,
    209
   ]
  ],
  "legs": [
   [
    216,
    264,
    160,
    350,
    115,
    461,
    111,
    491
   ],
   [
    286,
    266,
    342,
    350,
    361,
    460,
    417,
    487
   ]
  ],
  "cloth": [
   243,
   166,
   250,
   450,
   68
  ],
  "grips": [
   [
    "rightHand",
    347,
    209,
    478,
    30,
    30
   ],
   [
    "rightHand",
    429,
    99,
    480,
    51,
    30
   ],
   [
    "rightHand",
    294,
    184,
    432,
    202,
    23
   ],
   [
    "rightHand",
    347,
    209,
    298,
    278,
    23
   ],
   [
    "rightHand",
    309,
    244,
    326,
    238,
    25
   ]
  ],
  "twoHanded": true,
  "dominantGrip": "rightHand",
  "secondaryGrip": "leftHand",
  "dominantHand": "rightHand"
 },
 "specializations/destroyer-wand_shield.webp": {
  "classId": "destroyer",
  "branch": "wand_shield",
  "style": "shield",
  "root": [
   273,
   238
  ],
  "neck": [
   270,
   141
  ],
  "head": [
   268,
   106
  ],
  "arms": [
   [
    177,
    166,
    220,
    220,
    209,
    271
   ],
   [
    354,
    169,
    371,
    224,
    390,
    290
   ]
  ],
  "legs": [
   [
    226,
    266,
    188,
    362,
    167,
    461,
    163,
    490
   ],
   [
    301,
    267,
    322,
    363,
    327,
    460,
    379,
    486
   ]
  ],
  "cloth": [
   261,
   175,
   250,
   450,
   68
  ],
  "grips": [
   [
    "leftHand",
    125,
    207,
    110,
    296,
    73
   ],
   [
    "leftHand",
    77,
    224,
    142,
    278,
    65
   ],
   [
    "rightHand",
    390,
    290,
    447,
    351,
    15
   ],
   [
    "rightHand",
    413,
    339,
    480,
    351,
    30
   ]
  ],
  "shieldSide": "leftHand",
  "dominantGrip": "rightHand"
 },
 "specializations/shaman-spirits.webp": {
  "classId": "shaman",
  "branch": "spirits",
  "style": "ritual",
  "root": [
   265,
   232
  ],
  "neck": [
   270,
   130
  ],
  "head": [
   274,
   95
  ],
  "arms": [
   [
    180,
    158,
    159,
    203,
    87,
    221
   ],
   [
    322,
    157,
    349,
    213,
    430,
    214
   ]
  ],
  "legs": [
   [
    229,
    255,
    203,
    359,
    187,
    477,
    211,
    493
   ],
   [
    296,
    256,
    316,
    359,
    319,
    463,
    378,
    481
   ]
  ],
  "cloth": [
   262,
   156,
   244,
   426,
   74
  ],
  "grips": [
   [
    "rightHand",
    430,
    214,
    429,
    50,
    13
   ],
   [
    "rightHand",
    430,
    214,
    429,
    489,
    12
   ],
   [
    "rightHand",
    395,
    85,
    458,
    85,
    21
   ],
   [
    "rightHand",
    403,
    126,
    453,
    126,
    17
   ]
  ]
 },
 "specializations/shaman-dark_gods.webp": {
  "classId": "shaman",
  "branch": "dark_gods",
  "style": "doubleCut",
  "root": [
   267,
   232
  ],
  "neck": [
   275,
   128
  ],
  "head": [
   274,
   97
  ],
  "arms": [
   [
    185,
    163,
    148,
    220,
    122,
    280
   ],
   [
    349,
    160,
    368,
    222,
    397,
    286
   ]
  ],
  "legs": [
   [
    236,
    256,
    208,
    355,
    187,
    469,
    207,
    492
   ],
   [
    293,
    257,
    312,
    358,
    317,
    458,
    380,
    477
   ]
  ],
  "cloth": [
   260,
   151,
   257,
   424,
   68
  ],
  "grips": [
   [
    "leftHand",
    122,
    280,
    78,
    346,
    15
   ],
   [
    "leftHand",
    78,
    346,
    42,
    405,
    23
   ],
   [
    "rightHand",
    397,
    286,
    436,
    349,
    15
   ],
   [
    "rightHand",
    436,
    349,
    473,
    413,
    23
   ]
  ]
 },
 "specializations/shaman-nature.webp": {
  "classId": "shaman",
  "branch": "nature",
  "style": "doubleCut",
  "root": [
   263,
   231
  ],
  "neck": [
   274,
   128
  ],
  "head": [
   272,
   97
  ],
  "arms": [
   [
    182,
    164,
    143,
    218,
    115,
    280
   ],
   [
    324,
    164,
    350,
    223,
    381,
    286
   ]
  ],
  "legs": [
   [
    236,
    257,
    210,
    356,
    187,
    478,
    210,
    493
   ],
   [
    292,
    257,
    299,
    357,
    299,
    461,
    372,
    478
   ]
  ],
  "cloth": [
   257,
   155,
   250,
   419,
   60
  ],
  "grips": [
   [
    "leftHand",
    115,
    280,
    94,
    367,
    14
   ],
   [
    "leftHand",
    94,
    367,
    94,
    367,
    24
   ],
   [
    "rightHand",
    381,
    286,
    435,
    368,
    15
   ],
   [
    "rightHand",
    435,
    368,
    435,
    368,
    24
   ]
  ]
 },
 "specializations/elemental-darkness.webp": {
  "classId": "elemental",
  "branch": "darkness",
  "style": "staff",
  "root": [
   244,
   235
  ],
  "neck": [
   247,
   96
  ],
  "head": [
   247,
   57
  ],
  "arms": [
   [
    176,
    119,
    143,
    175,
    101,
    161
   ],
   [
    324,
    118,
    362,
    183,
    437,
    181
   ]
  ],
  "legs": [
   [
    215,
    252,
    202,
    350,
    194,
    467,
    176,
    484
   ],
   [
    276,
    252,
    299,
    350,
    327,
    467,
    340,
    496
   ]
  ],
  "cloth": [
   245,
   161,
   251,
   477,
   85
  ],
  "grips": [
   [
    "leftHand",
    101,
    161,
    105,
    5,
    20
   ],
   [
    "leftHand",
    101,
    161,
    95,
    489,
    15
   ],
   [
    "leftHand",
    71,
    46,
    136,
    46,
    26
   ]
  ]
 },
 "specializations/elemental-earth.webp": {
  "classId": "elemental",
  "branch": "earth",
  "style": "staff",
  "root": [
   244,
   238
  ],
  "neck": [
   250,
   96
  ],
  "head": [
   245,
   55
  ],
  "arms": [
   [
    176,
    120,
    148,
    177,
    108,
    160
   ],
   [
    342,
    122,
    362,
    193,
    380,
    243
   ]
  ],
  "legs": [
   [
    216,
    253,
    204,
    353,
    206,
    465,
    187,
    485
   ],
   [
    276,
    253,
    298,
    350,
    307,
    464,
    309,
    496
   ]
  ],
  "cloth": [
   243,
   168,
   252,
   474,
   85
  ],
  "grips": [
   [
    "leftHand",
    108,
    160,
    109,
    5,
    23
   ],
   [
    "leftHand",
    108,
    160,
    108,
    489,
    17
   ],
   [
    "leftHand",
    70,
    42,
    151,
    42,
    27
   ]
  ]
 },
 "specializations/elemental-water.webp": {
  "classId": "elemental",
  "branch": "water",
  "style": "staff",
  "root": [
   248,
   240
  ],
  "neck": [
   248,
   95
  ],
  "head": [
   247,
   56
  ],
  "arms": [
   [
    177,
    119,
    147,
    176,
    105,
    161
   ],
   [
    326,
    120,
    369,
    177,
    442,
    153
   ]
  ],
  "legs": [
   [
    215,
    253,
    204,
    353,
    203,
    467,
    185,
    489
   ],
   [
    275,
    253,
    298,
    354,
    306,
    466,
    310,
    496
   ]
  ],
  "cloth": [
   245,
   164,
   252,
   477,
   85
  ],
  "grips": [
   [
    "leftHand",
    105,
    161,
    108,
    3,
    22
   ],
   [
    "leftHand",
    105,
    161,
    106,
    487,
    17
   ],
   [
    "leftHand",
    69,
    46,
    149,
    46,
    28
   ]
  ]
 },
 "specializations/duelist-dual_swords.webp": {
  "classId": "duelist",
  "branch": "dual_swords",
  "style": "doubleCut",
  "root": [
   247,
   236
  ],
  "neck": [
   257,
   100
  ],
  "head": [
   249,
   60
  ],
  "arms": [
   [
    208,
    134,
    172,
    196,
    138,
    250
   ],
   [
    345,
    138,
    372,
    199,
    402,
    249
   ]
  ],
  "legs": [
   [
    206,
    256,
    197,
    357,
    192,
    451,
    145,
    472
   ],
   [
    279,
    258,
    340,
    354,
    376,
    465,
    376,
    491
   ]
  ],
  "cloth": [
   278,
   140,
   323,
   417,
   79
  ],
  "grips": [
   [
    "leftHand",
    138,
    250,
    13,
    415,
    21
   ],
   [
    "leftHand",
    106,
    261,
    170,
    261,
    16
   ],
   [
    "rightHand",
    402,
    249,
    275,
    432,
    22
   ],
   [
    "rightHand",
    367,
    270,
    427,
    270,
    19
   ]
  ]
 },
 "specializations/duelist-sword_shield.webp": {
  "classId": "duelist",
  "branch": "sword_shield",
  "style": "shield",
  "root": [
   250,
   233
  ],
  "neck": [
   252,
   95
  ],
  "head": [
   244,
   58
  ],
  "arms": [
   [
    207,
    129,
    166,
    192,
    126,
    251
   ],
   [
    326,
    131,
    359,
    178,
    395,
    202
   ]
  ],
  "legs": [
   [
    206,
    255,
    186,
    339,
    148,
    450,
    101,
    475
   ],
   [
    284,
    255,
    328,
    343,
    372,
    455,
    399,
    491
   ]
  ],
  "cloth": [
   266,
   143,
   308,
   425,
   80
  ],
  "grips": [
   [
    "leftHand",
    126,
    251,
    10,
    467,
    21
   ],
   [
    "leftHand",
    82,
    271,
    164,
    271,
    18
   ],
   [
    "rightHand",
    395,
    202,
    395,
    202,
    85
   ]
  ]
 },
 "specializations/duelist-rapier.webp": {
  "classId": "duelist",
  "branch": "rapier",
  "style": "blade",
  "root": [
   259,
   234
  ],
  "neck": [
   268,
   92
  ],
  "head": [
   254,
   57
  ],
  "arms": [
   [
    219,
    131,
    185,
    194,
    147,
    249
   ],
   [
    337,
    134,
    356,
    191,
    362,
    276
   ]
  ],
  "legs": [
   [
    232,
    255,
    245,
    356,
    228,
    450,
    184,
    475
   ],
   [
    292,
    255,
    335,
    354,
    356,
    460,
    328,
    492
   ]
  ],
  "cloth": [
   257,
   142,
   204,
   364,
   74
  ],
  "grips": [
   [
    "leftHand",
    147,
    249,
    20,
    465,
    14
   ],
   [
    "leftHand",
    99,
    260,
    180,
    260,
    23
   ]
  ]
 }
});
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=512);
function validateFemaleProfile(p){
 return !!p&&Object.hasOwn(P,p.classId)&&validPoint(p.root)&&validPoint(p.neck)&&validPoint(p.head)&&p.arms?.length===2&&p.legs?.length===2&&[...p.arms,...p.legs].every((v,i)=>Array.isArray(v)&&v.length===(i<2?6:8)&&v.every(x=>Number.isFinite(x)&&x>=0&&x<=512))&&p.cloth?.length===5&&validPoint(p.cloth.slice(0,2))&&validPoint(p.cloth.slice(2,4))&&p.cloth[4]>0&&p.grips?.length>0&&p.grips.every(g=>["leftHand","rightHand"].includes(g[0])&&validPoint(g.slice(1,3))&&validPoint(g.slice(3,5))&&Number.isFinite(g[5])&&g[5]>0&&g[5]<=85);
}
function femaleBones(p){
 const out=[["root",null,...p.root,...p.root,180],["torso","root",...p.root,...p.neck,66],["head","torso",...p.neck,...p.head,48]];
 for(let i=0;i<2;i++){const side=i?"right":"left",a=p.arms[i],l=p.legs[i];
  out.push([side+"UpperArm","torso",...a.slice(0,4),38],[side+"Forearm",side+"UpperArm",...a.slice(2,6),30],[side+"Hand",side+"Forearm",...a.slice(4,6),...a.slice(4,6),23],
  [side+"Thigh","root",...l.slice(0,4),44],[side+"Shin",side+"Thigh",...l.slice(2,6),35],[side+"Foot",side+"Shin",...l.slice(4,8),27]);}
 out.push(["cloth","torso",...p.cloth]);return out;
}
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),rot=(p,o,a)=>{let c=Math.cos(a),s=Math.sin(a),x=p[0]-o[0],y=p[1]-o[1];return[o[0]+x*c-y*s,o[1]+x*s+y*c]},dist=(p,a,b)=>{let x=b[0]-a[0],y=b[1]-a[1],z=x*x+y*y||1,t=cl(((p[0]-a[0])*x+(p[1]-a[1])*y)/z,0,1);return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)};
const ease=t=>(t=cl(t,0,1),t*t*(3-2*t));
function pose(k,m,t){let u=t/({attack:.82,hit:.44,death:1.05,victory:1.2}[m]||1),p={},s=(a,v)=>p[a]=v;
 if(m==="idle"){
  // Slow, readable breathing with a separate weight-shift rhythm.
  const breath=Math.sin(t*1.45),sway=Math.sin(t*.78),shift=Math.sin(t*.96),settle=Math.sin(t*1.9);
  s("torso",.018*breath+.009*sway);s("head",-.012*breath+.009*Math.sin(t*.57));
  s("leftThigh",.012*shift);s("rightThigh",-.012*shift);
  s("leftShin",.009*shift);s("rightShin",-.009*shift);
  s("leftUpperArm",.014*breath+.009*sway);s("rightUpperArm",-.014*breath+.009*sway);
  s("leftForearm",.009*settle);s("rightForearm",-.009*settle);
  s("leftHand",.012*Math.sin(t*1.12));s("rightHand",-.012*Math.sin(t*1.12+.35));
  ["robe","mantle","coat","spiritCloak"].forEach((a,i)=>s(a,.025*Math.sin(t*.82-i*.22)+.008*breath));
  // Class-specific silhouettes and idle character.
  if(k==="assassin"){s("torso",.014*breath+.016*sway);s("head",-.014*breath-.012*sway);s("leftUpperArm",-.018*breath);s("rightUpperArm",.012*breath);s("leftForearm",.018*settle);s("rightForearm",-.022*settle);s("leftHand",.018*Math.sin(t*1.35));s("rightHand",-.02*Math.sin(t*1.35+.4));s("coat",.038*Math.sin(t*.9));}
  else if(k==="bishop"){s("torso",.022*breath);s("head",-.016*breath+.006*sway);s("leftUpperArm",.009*breath);s("rightUpperArm",-.009*breath);s("staff",.012*Math.sin(t*.72));s("mantle",.032*Math.sin(t*.7));}
  else if(k==="dragonkin"){s("torso",.032*breath+.008*sway);s("head",-.02*breath);s("tail",.055*Math.sin(t*.82)+.018*Math.sin(t*1.4));s("leftUpperArm",.018*breath);s("rightUpperArm",-.016*breath);s("blade",.012*Math.sin(t*.78));}
  else if(k==="destroyer"){s("torso",.03*breath+.006*sway);s("head",-.014*breath);s("leftUpperArm",.022*breath);s("rightUpperArm",-.022*breath);s("leftForearm",.014*breath);s("rightForearm",-.014*breath);s("leftHand",.009*settle);s("rightHand",-.009*settle);s("armor",.014*breath);}
  else if(k==="elemental"){s("torso",.018*breath);s("head",-.014*breath);s("leftUpperArm",-.035*Math.sin(t*.9));s("rightUpperArm",.035*Math.sin(t*.9+.5));s("leftForearm",-.045*Math.sin(t*.9+.2));s("rightForearm",.045*Math.sin(t*.9+.7));s("leftHand",.025*Math.sin(t*1.1));s("rightHand",-.025*Math.sin(t*1.1+.5));s("robe",.04*Math.sin(t*.75));}
  else if(k==="duelist"){s("torso",.014*breath+.022*shift);s("head",-.012*breath);s("leftUpperArm",.012*settle);s("rightUpperArm",-.014*settle);s("leftForearm",.012*Math.sin(t*.85));s("rightForearm",-.014*Math.sin(t*.85+.3));s("coat",.034*Math.sin(t*.82));s("shield",.009*Math.sin(t*.7));s("rapier",.012*Math.sin(t*.8));}
  else if(k==="shaman"){s("torso",.024*breath);s("head",-.018*breath+.008*sway);s("leftUpperArm",.025*Math.sin(t*.82));s("rightUpperArm",-.025*Math.sin(t*.82+.6));s("leftHand",.02*Math.sin(t*1.15));s("rightHand",-.02*Math.sin(t*1.15+.6));s("spiritCloak",.045*Math.sin(t*.72));s("leftMace",.014*Math.sin(t*.76));s("rightMace",-.014*Math.sin(t*.76+.4));}
 }
 if(m==="attack"){let a=ease(u/.28)*(1-ease((u-.29)/.58)),b=Math.sin(Math.PI*cl((u-.24)/.48,0,1)),v={bishop:[-.03,.05,-.25,.8,-.2,-.55,.18,-.42],dragonkin:[-.18,.24,-.28,.9,-.18,-.75,.16,-.48],destroyer:[-.12,.18,-.2,.7,-.18,-.55,.18,-.72],elemental:[-.05,.08,-.2,-.42,-.2,-.35,.2,.42],shaman:[-.1,.14,-.3,.55,-.2,-.65,.3,-.55],duelist:[-.1,.12,-.18,.75,-.2,-.5,.08,-.12],assassin:[-.16,.22,-.48,.72,-.34,-.58,.22,-.42]}[k]||[-.1,.12,-.2,.65,-.16,-.48,.12,-.3];s("torso",v[0]*a+v[1]*b);s("leftUpperArm",v[2]*a+v[3]*b);s("leftForearm",v[4]*a+v[5]*b);s("rightUpperArm",v[6]*a+v[7]*b);s("rightForearm",-.12*a+.3*b);s("leftHand",.08*b);s("rightHand",-.08*b);s("leftShin",.08*b);s("rightShin",-.08*b);s("head",-.04*b);
  ["mantle","robe","coat","spiritCloak","tail"].forEach(x=>s(x,.08*b));
  if(k==="assassin")s("coat",-.2*a+.12*b);
  if(k==="bishop"){s("staff",-.16*a+.2*b);s("mantle",.13*b);}
  if(k==="dragonkin"){s("tail",-.18*a+.28*b);s("blade",-.12*a+.22*b);}
  if(k==="destroyer")s("armor",.12*b);
  if(k==="elemental"){s("robe",.16*b);s("leftHand",.16*b);s("rightHand",-.16*b);}
  if(k==="duelist"){s("shield",-.12*a+.1*b);s("rapier",-.2*a+.24*b);}
  if(k==="shaman"){s("leftMace",-.14*a+.2*b);s("rightMace",-.14*a+.2*b);s("spiritCloak",.16*b);}
 }
 if(m==="hit"){
  const impact=u<.22?ease(u/.22):Math.max(0,1-ease((u-.22)/.78));
  const rebound=Math.sin(Math.PI*cl((u-.22)/.78,0,1))*Math.max(0,1-u);
  const v={
   assassin:[-.19,.2,-.2,.26,.24,-.2,.08,-.06],
   bishop:[-.12,.13,-.1,.18,.12,-.12,.04,-.03],
   dragonkin:[-.17,.18,-.18,.24,.2,-.16,.06,-.04],
   destroyer:[-.1,.1,-.08,.14,.08,-.08,.03,-.02],
   elemental:[-.14,.16,-.16,.2,.17,-.14,.05,-.03],
   duelist:[-.2,.22,-.23,.28,.22,-.2,.09,-.07],
   shaman:[-.13,.15,-.13,.19,.16,-.13,.05,-.04]
  }[k]||[-.13,.15,-.13,.19,.16,-.13,.05,-.04];
  s("torso",v[0]*impact+.018*rebound);s("head",v[1]*impact-.012*rebound);
  s("leftUpperArm",v[2]*impact);s("rightUpperArm",v[3]*impact);
  s("leftForearm",v[4]*impact);s("rightForearm",v[5]*impact);
  s("leftHand",v[6]*impact);s("rightHand",v[7]*impact);
  s("leftThigh",.045*impact);s("rightThigh",-.035*impact);
  s("leftShin",.065*impact);s("rightShin",-.05*impact);
  if(k==="dragonkin")s("tail",-.12*impact+.035*rebound);
  if(k==="bishop")s("mantle",.09*impact);
  if(k==="assassin"||k==="duelist")s("coat",-.065*impact);
  if(k==="shaman")s("spiritCloak",.1*impact);
  if(k==="elemental")s("robe",.07*impact);
  // Recoil travels into the class weapon and off-hand gear.
  if(k==="assassin")s("blade",-.18*impact+.06*rebound);
  if(k==="bishop")s("staff",-.14*impact+.05*rebound);
  if(k==="dragonkin")s("blade",-.16*impact+.06*rebound);
  if(k==="destroyer"){s("weapon",-.12*impact+.04*rebound);s("armor",.06*impact);}
  if(k==="elemental"){s("leftHand",-.08*impact);s("rightHand",.08*impact);}
  if(k==="duelist"){s("rapier",-.18*impact+.06*rebound);s("shield",.1*impact);}
  if(k==="shaman"){s("leftMace",-.14*impact+.05*rebound);s("rightMace",-.14*impact+.05*rebound);}
 }
 if(m==="death"){
  const z=ease(u),v={
   assassin:[.34,-.28,-.72,.38,-.42,.24,.25,-.2,.12],
   bishop:[.5,-.22,-.38,.58,-.2,.36,.18,-.12,.08],
   dragonkin:[.42,-.3,-.62,.48,-.4,.32,.2,-.18,.32],
   destroyer:[.58,-.16,-.28,.34,-.18,.24,.24,-.2,.06],
   elemental:[.46,-.24,-.5,.52,-.32,.34,.18,-.16,.14],
   duelist:[.3,-.32,-.78,.44,-.48,.28,.28,-.22,.1],
   shaman:[.44,-.25,-.48,.6,-.3,.4,.2,-.18,.24]
  }[k]||[.45,-.22,-.5,.5,-.3,.35,.2,-.18,.1];
  s("torso",v[0]*z);s("head",v[1]*z);
  s("leftUpperArm",v[2]*z);s("rightUpperArm",v[3]*z);
  s("leftForearm",v[4]*z);s("rightForearm",v[5]*z);
  s("leftThigh",v[6]*z);s("rightThigh",-v[6]*.9*z);
  s("leftShin",v[7]*z);s("rightShin",-v[7]*.9*z);
  s("leftHand",v[8]*z);s("rightHand",-v[8]*.85*z);
  if(k==="dragonkin")s("tail",.42*z);
  if(k==="bishop")s("mantle",.18*z);
  if(k==="assassin"||k==="duelist")s("coat",.22*z);
  if(k==="elemental")s("robe",.2*z);
  if(k==="shaman")s("spiritCloak",.26*z);
 }
 if(m==="victory"){let z=1-ease(u),v={assassin:[-.12,-.18,.72,-.48,.5,-.35,.18,-.2],bishop:[-.08,-.08,-.62,.68,-.34,.42,-.22,.3],dragonkin:[-.16,-.1,-.72,.8,-.4,.62,.22,.35],destroyer:[.12,.08,-.82,-.72,-.48,-.42,.34,.3],elemental:[-.1,-.12,-.78,.76,-.38,.38,.16,-.16],duelist:[-.14,-.12,-.72,.18,-.4,.52,.22,-.18],shaman:[-.06,-.04,-.7,.74,-.35,.48,.28,-.3]}[k]||[-.04,-.05,-.3,.28,-.16,-.14,-.08,.08];s("torso",v[0]*z);s("head",v[1]*z);s("leftUpperArm",v[2]*z);s("rightUpperArm",v[3]*z);s("leftForearm",v[4]*z);s("rightForearm",v[5]*z);s("leftHand",v[6]*z);s("rightHand",v[7]*z);s("leftShin",-.06*z);s("rightShin",.06*z);["mantle","robe","coat","spiritCloak","tail"].forEach(x=>s(x,((k==="dragonkin"||k==="shaman")?.28:.12)*z));}
 return p;
}
// Conservative image-specific motion: arms articulate; hand-bound weapons use
// exactly the same transform as the grip. Never move the whole sprite.
function femalePose(profile,m,t){
 const a={},set=(id,n)=>a[id]=n,u=cl(t/({attack:.82,hit:.44,death:1.05,victory:1.2}[m]||1),0,1);
 if(m==="idle"){const b=Math.sin(t*1.7);set("torso",.009*b);set("head",-.008*b);set("cloth",.014*Math.sin(t*.9));set("leftUpperArm",.012*b);set("rightUpperArm",-.012*b);return a;}
 const wind=ease(u/.25)*(1-ease((u-.25)/.45)),hit=Math.sin(Math.PI*cl((u-.22)/.67,0,1));
 if(m==="attack"){
  const clips={daggers:[-.12,.28,-.12,-.24],doubleCut:[-.16,.32,.19,-.28],staff:[-.045,.11,-.13,.18],casting:[-.025,.06,-.18,.25],blade:[-.14,.24,.048,-.13],heavy:[-.12,.20,.06,-.12],shield:[-.12,.25,-.04,.055],ritual:[-.12,.15,-.06,.13]};
  const v=clips[profile.style]||clips.staff;set("torso",-.025*wind+.048*hit);set("head",-.018*hit);set("cloth",.035*hit);
  set("leftUpperArm",v[0]*wind+v[1]*hit);set("leftForearm",-.12*wind-.12*hit);set("rightUpperArm",v[2]*wind+v[3]*hit);set("rightForearm",.07*wind+.10*hit);
  if(profile.style==="doubleCut"){set("rightUpperArm",-.22*Math.sin(Math.PI*cl((u-.42)/.55,0,1)));set("rightForearm",.17*Math.sin(Math.PI*cl((u-.42)/.55,0,1)));}
  if(profile.style==="staff"||profile.style==="casting"){set("leftForearm",.06*hit);set("leftHand",-.035*hit);if(profile.style==="casting"){set("rightForearm",.18*hit);set("rightHand",-.12*hit);}}
  if(profile.style==="ritual"){set("rightForearm",-.07*hit);set("rightHand",-.04*hit);}
  if(profile.style==="shield"){set("rightForearm",-.02*hit);set("rightHand",0);}
  switch(profile.branch){
   case "poison":set("leftUpperArm",.16*hit-.06*wind);set("leftForearm",-.19*hit);set("rightUpperArm",-.10*hit);break;
   case "execution":set("leftUpperArm",.25*hit-.17*wind);set("leftForearm",-.15*hit);set("torso",.07*hit);break;
   case "exorcism":set("leftUpperArm",.12*hit);set("rightUpperArm",.20*hit);set("rightHand",.08*hit);break;
   case "healing":set("rightUpperArm",-.17*hit);set("rightForearm",-.22*hit);set("rightHand",.04*hit);break;
   case "buffs":set("leftForearm",.025*hit);set("rightUpperArm",.24*hit);set("rightForearm",.19*hit);break;
   case "fire_dragon":set("leftUpperArm",.30*hit-.13*wind);set("torso",.055*hit);break;
   case "ice_dragon":set("leftUpperArm",.16*hit);set("rightForearm",-.025*hit);set("torso",.022*hit);break;
   case "black_dragon":set("leftUpperArm",.23*hit-.18*wind);set("leftHand",-.06*hit);break;
   case "fists":set("leftUpperArm",.21*hit);set("leftForearm",-.23*hit);set("rightUpperArm",-.16*Math.sin(Math.PI*cl((u-.35)/.60,0,1)));set("rightForearm",.19*hit);break;
   case "greatsword":set("leftUpperArm",.06*hit);set("leftForearm",-.05*hit);set("rightUpperArm",-.095*wind+.12*hit);set("rightForearm",.06*hit);set("torso",.035*hit);break;
   case "wand_shield":set("leftUpperArm",-.025*hit);set("leftForearm",.02*hit);set("rightUpperArm",-.13*hit);set("rightForearm",.17*hit);break;
   case "darkness":set("rightUpperArm",.18*hit);set("rightForearm",-.16*hit);set("rightHand",.075*hit);break;
   case "water":set("rightUpperArm",-.13*hit);set("rightForearm",.22*hit);set("rightHand",-.10*hit);break;
   case "earth":set("leftUpperArm",.11*hit);set("rightForearm",-.10*hit);set("torso",.06*hit);break;
   case "dual_swords":set("leftUpperArm",.27*hit);set("rightUpperArm",-.25*Math.sin(Math.PI*cl((u-.40)/.56,0,1)));break;
   case "sword_shield":set("leftForearm",-.20*hit);set("rightUpperArm",-.045*hit);break;
   case "rapier":set("leftUpperArm",.19*hit);set("leftForearm",-.21*hit);set("rightUpperArm",-.08*hit);break;
   case "spirits":set("leftUpperArm",-.20*hit);set("leftForearm",-.11*hit);set("rightForearm",.045*hit);break;
   case "dark_gods":set("leftUpperArm",.21*hit);set("rightUpperArm",-.19*hit);set("torso",.06*hit);break;
   case "nature":set("leftUpperArm",.24*hit);set("rightUpperArm",-.23*Math.sin(Math.PI*cl((u-.38)/.58,0,1)));set("rightForearm",.13*hit);break;
  }

 }
 if(m==="hit"){const x=Math.sin(Math.PI*u);set("torso",-.085*x);set("head",.045*x);set("leftUpperArm",-.055*x);set("rightUpperArm",.07*x);set("cloth",-.055*x);}
 if(m==="death"){const z=ease(u);set("torso",.19*z);set("head",-.10*z);set("leftUpperArm",-.17*z);set("rightUpperArm",.16*z);set("leftForearm",-.08*z);set("rightForearm",.08*z);set("leftThigh",.045*z);set("rightThigh",-.045*z);set("cloth",.08*z);}
 if(m==="victory"){const z=Math.sin(Math.PI*u);set("torso",-.035*z);set("head",-.03*z);set("leftUpperArm",-.11*z);set("rightUpperArm",.16*z);set("rightForearm",.1*z);set("cloth",.04*z);}
 return a;
}
function affine(s,d){let[p0,p1,p2]=s,[q0,q1,q2]=d,den=p0[0]*(p1[1]-p2[1])+p1[0]*(p2[1]-p0[1])+p2[0]*(p0[1]-p1[1]);if(Math.abs(den)<1e-5)return null;let a=(q0[0]*(p1[1]-p2[1])+q1[0]*(p2[1]-p0[1])+q2[0]*(p0[1]-p1[1]))/den,c=(q0[0]*(p2[0]-p1[0])+q1[0]*(p0[0]-p2[0])+q2[0]*(p1[0]-p0[0]))/den,e=(q0[0]*(p1[0]*p2[1]-p2[0]*p1[1])+q1[0]*(p2[0]*p0[1]-p0[0]*p2[1])+q2[0]*(p0[0]*p1[1]-p1[0]*p0[1]))/den,b=(q0[1]*(p1[1]-p2[1])+q1[1]*(p2[1]-p0[1])+q2[1]*(p0[1]-p1[1]))/den,dv=(q0[1]*(p2[0]-p1[0])+q1[1]*(p0[0]-p2[0])+q2[1]*(p1[0]-p0[0]))/den,f=(q0[1]*(p1[0]*p2[1]-p2[0]*p1[1])+q1[1]*(p2[0]*p0[1]-p0[0]*p2[1])+q2[1]*(p0[0]*p1[1]-p1[0]*p0[1]))/den;return[a,b,c,dv,e,f]}
const TEXC=new Map();function keepTex(src,tex){try{const c=d.createElement("canvas");c.width=tex.width;c.height=tex.height;c.getContext("2d").drawImage(tex,0,0);TEXC.set(src,c);if(TEXC.size>12)TEXC.delete(TEXC.keys().next().value)}catch(e){}}
class Rig{
 constructor(img,stage,k,profile,key){
 this.img=img;this.stage=stage;this.k=k;this.profile=profile;this.key=key;
 this.bones=(profile?femaleBones(profile):P[k].b).map(([id,parent,x,y,bx,by,r])=>({id,parent,a:[x,y],b:[bx,by],r}));
 this.by=new Map(this.bones.map(b=>[b.id,b]));this.ch=new Map(this.bones.map(b=>{let a=[],n=b;while(n){a.unshift(n);n=n.parent?this.by.get(n.parent):null}return[b.id,a]}));
 const cols=profile?24:C,rows=profile?30:R;this.v=[];
 for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){let p=[W*x/cols,H*y/rows],a=[];
  if(profile){
   const grip=profile.grips.map(g=>[g,dist(p,g.slice(1,3),g.slice(3,5))/g[5]]).sort((a,b)=>a[1]-b[1])[0];
   if(grip?.[1]<=1){this.v.push({p,w:[[profile.twoHanded?profile.dominantHand:grip[0][0],1]]});continue;}
   if(p[1]>412){this.v.push({p,w:[]});continue;}
  }
  for(let b of this.bones)if(b.id!=="root"){let q=Math.max(0,1-dist(p,b.a,b.b)/b.r);if(q)a.push([b.id,q*q])}
  a.sort((x,y)=>y[1]-x[1]);let top=a.slice(0,3),sum=top.reduce((n,x)=>n+x[1],0);this.v.push({p,w:sum?top.map(x=>[x[0],x[1]/sum]):[]});
 }
 this.tr=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let a=y*(cols+1)+x,b=a+1,c=a+cols+1,e=c+1;this.tr.push([a,b,e],[a,e,c])}
 this.cv=d.createElement("canvas");this.cv.className="tb-class-rig-canvas";this.cv.dataset.rigGender=profile?"female":"male";this.cv.dataset.rigKey=key;this.cv.width=W;this.cv.height=H;this.ctx=this.cv.getContext("2d",{alpha:true,desynchronized:true});this.wrap=d.createElement("div");this.wrap.className="tb-class-rig-wrap";this.wrap.appendChild(this.cv);
 this.tex=d.createElement("canvas");this.tex.width=W;this.tex.height=H;this.tx=this.tex.getContext("2d",{alpha:true});if(!this.ctx||!this.tx)throw Error("Rig canvas unavailable");
 this.mode="idle";this.cv.dataset.clip="idle";this.start=performance.now();this.last=0;this.dead=false;this.src=img.src||img.currentSrc;this.im=new Image();
 this.event=e=>this.from(e.detail?.className,true);this.onImageError=()=>this.fail();this.onImageLoad=()=>this.resize();img.addEventListener("tb:combat-animation",this.event);img.addEventListener("error",this.onImageError);img.addEventListener("load",this.onImageLoad);
 if(getComputedStyle(stage).position==="static")stage.style.position="relative";stage.appendChild(this.wrap);registry.add(this);
 this.resize();if(typeof ResizeObserver!=="undefined"){this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(img);this.ro.observe(stage);}
 this.mo=new MutationObserver(()=>this.check());this.mo.observe(img,{attributes:true,attributeFilter:["class","src"]});
 const ready=()=>{if(this.dead||resolve(this.img)?.key!==this.key)return;try{this.loaded=true;this.render(0);this.frameReady=true;this.resize();}catch(_){this.fail();}};
 this.im.onload=()=>{if(this.dead||resolve(this.img)?.key!==this.key)return;try{if(profile&&(this.im.naturalWidth!==1000||this.im.naturalHeight!==1778))throw Error("Unexpected female rig source dimensions");this.tx.clearRect(0,0,W,H);this.tx.drawImage(this.im,0,0,W,H);keepTex(this.src,this.tex);ready();}catch(_){this.fail();}};
 this.im.onerror=()=>this.fail();const hit=TEXC.get(this.src);if(hit){this.tx.drawImage(hit,0,0,W,H);ready();}else this.im.src=this.src;
 this.tick=this.tick.bind(this);this.check();if(!this.dead)this.raf=requestAnimationFrame(this.tick);
 }

 resize(){if(this.dead)return false;const a=this.img.getBoundingClientRect(),b=this.stage.getBoundingClientRect(),iw=this.img.naturalWidth,ih=this.img.naturalHeight;
  // Texture decode and DOM image/layout are separate asynchronous operations.
  // Never cover the visible source with an unpositioned default 512px canvas.
  if(![a.left,a.top,a.width,a.height,b.left,b.top,b.width,b.height,iw,ih].every(Number.isFinite)||a.width<=0||a.height<=0||b.width<=0||b.height<=0||iw<=0||ih<=0){this.wrap.style.visibility="hidden";this.img.classList.remove("tb-class-rig-source");return false;}
  this.wrap.style.cssText="position:absolute;pointer-events:none;overflow:visible;z-index:4;left:"+(a.left-b.left+this.stage.scrollLeft)+"px;top:"+(a.top-b.top+this.stage.scrollTop)+"px;width:"+a.width+"px;height:"+a.height+"px";
  const ratio=iw/ih,fh=Math.min(a.width/ratio,a.height),fw=fh*ratio;this.cv.style.cssText="position:absolute;pointer-events:none;width:"+fw+"px;height:"+fh+"px;left:"+((a.width-fw)/2)+"px;top:"+(a.height-fh)+"px;filter:"+getComputedStyle(this.img).filter;
  if(this.frameReady&&this.img.isConnected)this.img.classList.add("tb-class-rig-source");else this.wrap.style.visibility="hidden";return true;
 }
 play(m){this.rate=m==="attack"?(this.img.closest(".tb-fast-battle")?3.9:1.78):1;this.mode=m;this.cv.dataset.clip=m;this.start=performance.now();this.cv.style.opacity="1";this.attackPainted=0;
  // Preserve the established immediate female wind-up. Male rigs use
  // their ordinary RAF; no new synchronous draws, timers or frame loops.
  if(m==="attack"&&this.profile&&this.loaded&&!this.dead){try{this.render(.12);this.attackPainted=1;this.last=this.start;}catch(_){this.fail();}}
 }
 from(c,force){let m=c==="tb-attack-"+this.k?"attack":/tb-hero-hit-react|tb-flinch/.test(c)?"hit":c==="tb-actor-death"?"death":c==="tb-hero-victory-pose"?"victory":null;if(m&&(force||this.active!==c)){this.active=c;this.play(m)}}
 check(){if(this.dead)return;const next=resolve(this.img);if(next?.key!==this.key){this.restore();schedule();return}
 for(let c of ["tb-actor-death","tb-attack-"+this.k,"tb-hero-hit-react","tb-flinch","tb-hero-victory-pose"])if(this.img.classList.contains(c)){this.from(c);return}
 this.active="";if(this.mode==="dead"&&this.profile)this.play("idle");
 }

 deform(p,b,a){let q=p;for(let n of this.ch.get(b.id)){let z=a[n.id]||0;if(z){let o=n.a;for(let par of this.ch.get(n.id).slice(0,-1)){let v=a[par.id]||0;if(v)o=rot(o,par.a,v)}q=rot(q,o,z)}}return q}
 render(t){
  // Each bone chain is affine. Evaluate its basis once, then blend at each vertex.
  const baseAngles=this.profile?femalePose(this.profile,this.mode,t):pose(this.k,this.mode,t),a=w.TowerboundVisual210RigDirection?.direct(baseAngles,this.k,this.stage.dataset.heroBranch,this.mode,t,!!this.profile,this.img.dataset.tbTechnique)||baseAngles,matrices=new Map();
  // Long blades/staves must remain inside texture; soften the pose rather than
  // cropping tips. No global translation or grounding change.
  if(this.profile)for(let attempt=0;attempt<5;attempt++){
   const out=this.profile.grips.some(g=>[g.slice(1,3),g.slice(3,5)].some(p=>{const q=this.deform(p,this.by.get(g[0]),a);return q[0]<2||q[0]>510||q[1]<2||q[1]>510;}));
   if(!out)break;for(const id of Object.keys(a))a[id]*=.65;
  }
  for(const bone of this.bones){
   const [x,y]=this.deform([0,0],bone,a),u=this.deform([1,0],bone,a),v=this.deform([0,1],bone,a);
   matrices.set(bone.id,[u[0]-x,u[1]-y,v[0]-x,v[1]-y,x,y]);
  }
  const pts=this.v.map(v=>{
   if(!v.w.length)return v.p;
   let x=0,y=0;
   for(const [id,z] of v.w){
    const m=matrices.get(id);
    x+=(m[0]*v.p[0]+m[2]*v.p[1]+m[4])*z;
    y+=(m[1]*v.p[0]+m[3]*v.p[1]+m[5])*z;
   }
   return [x,y];
  });
  this.ctx.clearRect(0,0,W,H);
  if(w.TowerboundArena?.mesh(this.ctx,this.tex,this.v,this.tr,pts,this.src))return;
  for(let tri of this.tr){let s=tri.map(i=>this.v[i].p),q=tri.map(i=>pts[i]),m=affine(s,q);if(!m)continue;this.ctx.save();this.ctx.beginPath();this.ctx.moveTo(...q[0]);this.ctx.lineTo(...q[1]);this.ctx.lineTo(...q[2]);this.ctx.closePath();this.ctx.clip();this.ctx.setTransform(...m);this.ctx.drawImage(this.tex,0,0,W,H);this.ctx.restore()}}
 tick(now){if(this.dead)return;if(!this.img.isConnected||resolve(this.img)?.key!==this.key||motionBlocked()){this.restore();return}
 try{if(this.loaded&&now-this.last>=(this.mode==="idle"?F:1000/60)-1){this.last=now;let dur=({attack:820,hit:440,death:1050,victory:1200})[this.mode],t=(now-this.start)*(this.rate||1)/1000;
 if(this.mode==="attack"&&this.attackPainted<2){const sample=w.TowerboundVisual210RigDirection?.attackSample(t,this.attackPainted);if(sample){if(sample.time!==t)this.start=now-sample.time*1000/(this.rate||1);t=sample.time;this.attackPainted=sample.painted;}}
 if(dur&&t>=dur/1000){if(this.mode==="death"){this.render(dur/1000);this.mode="dead";this.cv.dataset.clip="dead";this.cv.style.opacity=this.profile?"1":"0"}else{this.mode="idle";this.cv.dataset.clip="idle";this.rate=1;this.start=now;t=0}}if(this.mode!=="dead")this.render(this.mode==="attack"&&this.profile?Math.max(.12,t):t);if(this.mode==="death"&&!this.profile)this.cv.style.opacity=String(Math.max(0,1-t/1.05))}}catch(_){this.fail();return}
 this.raf=requestAnimationFrame(this.tick);
 }
 fail(){failed.set(this.img,this.key);this.restore();}
 restore(){if(this.dead)return;this.dead=true;registry.delete(this);cancelAnimationFrame(this.raf);this.mo?.disconnect();this.ro?.disconnect();this.img.removeEventListener("tb:combat-animation",this.event);this.img.removeEventListener("error",this.onImageError);this.img.removeEventListener("load",this.onImageLoad);this.im.onload=this.im.onerror=null;this.img.classList.remove("tb-class-rig-source");this.wrap?.remove();if(this.img.__tbRig===this)this.img.__tbRig=null;}
}
const registry=new Set(),failed=new WeakMap(),motion=w.matchMedia?.("(prefers-reduced-motion: reduce)");
function femaleKey(src){const x=String(src||"").split(/[?#]/)[0];const match=x.match(/(?:^|\/)assets\/characters\/female\/(.+)$/);return match?.[1]||"";}
function resolve(img){
 const stage=img.closest(".new-hero-stage");if(!stage||stage.dataset.heroRear==="true")return null;const gender=stage.dataset.heroGender||"male",classId=String(stage.dataset.heroClass||img.dataset.heroClass||"").toLowerCase(),branch=String(stage.dataset.heroBranch||""),src=img.src||img.currentSrc||img.getAttribute("src")||"";
 if(gender==="female"){const key=femaleKey(src),p=FP[key];if(!p||!validateFemaleProfile(p)||p.classId!==classId||(p.branch&&p.branch!==branch))return null;return{k:classId,profile:p,key:"female:"+key+":"+branch+":"+src};}
 let k=Object.keys(P).find(k=>classId.includes(k));if(!k)k=Object.keys(P).find(k=>P[k].src.test(src));if(!k||(k==="assassin"&&w.__TB_ASSASSIN_RIG_V1__))return null;return{k,profile:null,key:"male:"+k+":"+branch+":"+src};
}
function mount(img,spec){if(!spec||failed.get(img)===spec.key)return;if(spec.profile&&img.__tbAssassinRig){img.__tbAssassinRig.restore();img.__tbAssassinRig=null;}const stage=img.closest(".new-hero-stage");if(!stage)return;
 try{const rig=new Rig(img,stage,spec.k,spec.profile,spec.key);if(!rig.dead)img.__tbRig=rig;}catch(_){failed.set(img,spec.key);for(const rig of registry)if(rig.img===img)rig.restore();img.classList.remove("tb-class-rig-source");}
}
function motionBlocked(){return d.hidden||motion?.matches||d.body?.classList?.contains('tbp-low-effects')||d.body?.classList?.contains('tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles===true;}
function scan(){if(motionBlocked()){for(const rig of [...registry])rig.restore();return;}for(const rig of [...registry])if(!rig.img.isConnected||resolve(rig.img)?.key!==rig.key)rig.restore();
 d.querySelectorAll("#tbRpg .new-hero-stage-img").forEach(img=>{const spec=resolve(img);if(img.__tbRig?.dead)img.__tbRig=null;if(!img.__tbRig)mount(img,spec);});
}
let pending=false;function schedule(){if(pending)return;pending=true;queueMicrotask(()=>{pending=false;scan();});}

let style=d.createElement("style");style.id="tb-class-rig-style-v3";style.textContent=".tb-class-rig-wrap{pointer-events:none}.tb-class-rig-canvas{display:block;pointer-events:none}.tb-class-rig-source{opacity:0!important;visibility:hidden!important}@media(prefers-reduced-motion:reduce){.tb-class-rig-canvas{display:none!important}.tb-class-rig-source{opacity:1!important;visibility:visible!important}}";d.head.appendChild(style);
new MutationObserver(schedule).observe(d.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["src","data-hero-class","data-hero-gender","data-hero-branch"]});motion?.addEventListener?.("change",scan);d.addEventListener("visibilitychange",scan);let previousBlocked=motionBlocked();if(d.body)new MutationObserver(()=>{const blocked=motionBlocked();if(blocked!==previousBlocked){previousBlocked=blocked;scan();}}).observe(d.body,{attributes:true,attributeFilter:["class"]});if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",scan,{once:true});else scan();w.TowerBoundClassRigs={scan,classes:Object.keys(P),femaleProfiles:()=>Object.keys(FP).filter(k=>validateFemaleProfile(FP[k])),inspect:img=>{const s=resolve(img);return s?{key:s.key,k:s.k,female:!!s.profile}:null;},activeCount:()=>registry.size};
})(window);