// LightCraft - テクスチャアトラス (200ブロック対応)
import * as THREE from 'three';
import { BlockType as B } from './blocks.js';
import { EXTRA } from './blocks.js';

const TL = 16, COLS = 16, ROWS = 16;

// テクスチャスロット
const T = {
    GRASS_TOP:0, GRASS_SIDE:1, DIRT:2, STONE:3, OAK_BARK:4, OAK_RING:5,
    OAK_LEAF:6, SAND:7, SNOW:8, BEDROCK:9, OAK_PLANK:10, COBBLE:11,
    GLASS:12, WATER:13, BRICK:14, STONE_BRICK:15,
    MOSSY_COBBLE:16, SSTONE_TOP:17, SSTONE_SIDE:18, GRAVEL:19, CLAY:20, ICE:21,
    BIRCH_BARK:22, BIRCH_RING:23, BIRCH_PLANK:24, SPRUCE_BARK:25, SPRUCE_RING:26,
    SPRUCE_PLANK:27, BIRCH_LEAF:28, GOLD:29, IRON:30, DIAMOND:31,
    EMERALD:32, LAPIS:33, REDSTONE:34, W_WHITE:35, W_RED:36,
    GRANITE:37, P_GRANITE:38, DIORITE:39, P_DIORITE:40, ANDESITE:41, P_ANDESITE:42,
    JUNGLE_BARK:43, JUNGLE_RING:44, JUNGLE_PLANK:45, ACACIA_BARK:46, ACACIA_RING:47,
    ACACIA_PLANK:48, DOAK_BARK:49, DOAK_RING:50, DOAK_PLANK:51,
    COAL_ORE:52, IRON_ORE:53, GOLD_ORE:54, DIAMOND_ORE:55, EMERALD_ORE:56,
    REDSTONE_ORE:57, LAPIS_ORE:58,
    W_ORANGE:59, W_YELLOW:60, W_LIME:61, W_GREEN:62, W_CYAN:63, W_LBLUE:64,
    W_BLUE:65, W_PURPLE:66, W_MAGENTA:67, W_PINK:68, W_BROWN:69, W_BLACK:70,
    W_GRAY:71, W_LGRAY:72,
    C_WHITE:73, C_RED:74, C_ORANGE:75, C_YELLOW:76, C_GREEN:77, C_BLUE:78,
    C_PURPLE:79, C_BLACK:80,
    TERRA:81, TERRA_R:82, TERRA_O:83, TERRA_BR:84,
    OBSIDIAN:85, QUARTZ_TOP:86, QUARTZ_SIDE:87, SM_QUARTZ:88,
    PRISMARINE:89, D_PRISMARINE:90, MOSS:91,
    CRAFT_TOP:92, CRAFT_SIDE:93, FURN_TOP:94, FURN_SIDE:95, FURN_FRONT:96,
    BOOKSHELF:97, TNT_TOP:98, TNT_SIDE:99, SPONGE:100,
    HAY_TOP:101, HAY_SIDE:102, MELON_TOP:103, MELON_SIDE:104,
    PUMPKIN_TOP:105, PUMPKIN_SIDE:106,
    NETHER:107, SOUL:108, GLOW:109, NBRICK:110, MAGMA:111,
    ENDSTONE:112, PURPUR:113, COPPER:114, W_COPPER:115,
    PACKED_ICE:116, BONE_TOP:117, BONE_SIDE:118,
};

// ブロック→テクスチャ面マッピング
const F = {};
function f(bt, top, bot, side) { F[bt] = { top, bottom: bot, side }; }
function f1(bt, t) { F[bt] = { top: t, bottom: t, side: t }; }
function fLog(bt, bark, ring) { F[bt] = { top: ring, bottom: ring, side: bark }; }
function fTB(bt, top, side) { F[bt] = { top, bottom: top, side }; }

f(B.GRASS, T.GRASS_TOP, T.DIRT, T.GRASS_SIDE);
f1(B.DIRT, T.DIRT); f1(B.STONE, T.STONE); f1(B.SAND, T.SAND);
fLog(B.WOOD, T.OAK_BARK, T.OAK_RING);
f1(B.LEAVES, T.OAK_LEAF); f1(B.SNOW, T.SNOW); f1(B.BEDROCK, T.BEDROCK);
f1(B.PLANKS, T.OAK_PLANK); f1(B.COBBLE, T.COBBLE); f1(B.GLASS, T.GLASS);
f1(B.WATER, T.WATER); f1(B.BRICK, T.BRICK); f1(B.STONE_BRICK, T.STONE_BRICK);
f1(B.MOSSY_COBBLE, T.MOSSY_COBBLE);
fTB(B.SANDSTONE, T.SSTONE_TOP, T.SSTONE_SIDE);
f1(B.GRAVEL, T.GRAVEL); f1(B.CLAY, T.CLAY); f1(B.ICE, T.ICE);
fLog(B.BIRCH_WOOD, T.BIRCH_BARK, T.BIRCH_RING);
f1(B.BIRCH_PLANKS, T.BIRCH_PLANK);
fLog(B.SPRUCE_WOOD, T.SPRUCE_BARK, T.SPRUCE_RING);
f1(B.SPRUCE_PLANKS, T.SPRUCE_PLANK);
f1(B.BIRCH_LEAVES, T.BIRCH_LEAF);
f1(B.GOLD_BLOCK, T.GOLD); f1(B.IRON_BLOCK, T.IRON);
f1(B.DIAMOND_BLOCK, T.DIAMOND); f1(B.EMERALD_BLOCK, T.EMERALD);
f1(B.LAPIS_BLOCK, T.LAPIS); f1(B.REDSTONE_BLOCK, T.REDSTONE);
f1(B.WOOL_WHITE, T.W_WHITE); f1(B.WOOL_RED, T.W_RED);
f1(B.GRANITE, T.GRANITE); f1(B.POLISHED_GRANITE, T.P_GRANITE);
f1(B.DIORITE, T.DIORITE); f1(B.POLISHED_DIORITE, T.P_DIORITE);
f1(B.ANDESITE, T.ANDESITE); f1(B.POLISHED_ANDESITE, T.P_ANDESITE);
fLog(B.JUNGLE_WOOD, T.JUNGLE_BARK, T.JUNGLE_RING); f1(B.JUNGLE_PLANKS, T.JUNGLE_PLANK);
fLog(B.ACACIA_WOOD, T.ACACIA_BARK, T.ACACIA_RING); f1(B.ACACIA_PLANKS, T.ACACIA_PLANK);
fLog(B.DARK_OAK_WOOD, T.DOAK_BARK, T.DOAK_RING); f1(B.DARK_OAK_PLANKS, T.DOAK_PLANK);
f1(B.COAL_ORE, T.COAL_ORE); f1(B.IRON_ORE, T.IRON_ORE);
f1(B.GOLD_ORE, T.GOLD_ORE); f1(B.DIAMOND_ORE, T.DIAMOND_ORE);
f1(B.EMERALD_ORE, T.EMERALD_ORE); f1(B.REDSTONE_ORE, T.REDSTONE_ORE);
f1(B.LAPIS_ORE, T.LAPIS_ORE);
f1(B.WOOL_ORANGE, T.W_ORANGE); f1(B.WOOL_YELLOW, T.W_YELLOW);
f1(B.WOOL_LIME, T.W_LIME); f1(B.WOOL_GREEN, T.W_GREEN);
f1(B.WOOL_CYAN, T.W_CYAN); f1(B.WOOL_LIGHT_BLUE, T.W_LBLUE);
f1(B.WOOL_BLUE, T.W_BLUE); f1(B.WOOL_PURPLE, T.W_PURPLE);
f1(B.WOOL_MAGENTA, T.W_MAGENTA); f1(B.WOOL_PINK, T.W_PINK);
f1(B.WOOL_BROWN, T.W_BROWN); f1(B.WOOL_BLACK, T.W_BLACK);
f1(B.WOOL_GRAY, T.W_GRAY); f1(B.WOOL_LIGHT_GRAY, T.W_LGRAY);
f1(B.CONCRETE_WHITE, T.C_WHITE); f1(B.CONCRETE_RED, T.C_RED);
f1(B.CONCRETE_ORANGE, T.C_ORANGE); f1(B.CONCRETE_YELLOW, T.C_YELLOW);
f1(B.CONCRETE_GREEN, T.C_GREEN); f1(B.CONCRETE_BLUE, T.C_BLUE);
f1(B.CONCRETE_PURPLE, T.C_PURPLE); f1(B.CONCRETE_BLACK, T.C_BLACK);
f1(B.TERRACOTTA, T.TERRA); f1(B.TERRACOTTA_RED, T.TERRA_R);
f1(B.TERRACOTTA_ORANGE, T.TERRA_O); f1(B.TERRACOTTA_BROWN, T.TERRA_BR);
f1(B.OBSIDIAN, T.OBSIDIAN);
fTB(B.QUARTZ, T.QUARTZ_TOP, T.QUARTZ_SIDE);
f1(B.SMOOTH_QUARTZ, T.SM_QUARTZ);
f1(B.PRISMARINE, T.PRISMARINE); f1(B.DARK_PRISMARINE, T.D_PRISMARINE);
f1(B.MOSS_BLOCK, T.MOSS);
fTB(B.CRAFTING_TABLE, T.CRAFT_TOP, T.CRAFT_SIDE);
f(B.FURNACE, T.FURN_TOP, T.FURN_TOP, T.FURN_FRONT);
fTB(B.BOOKSHELF, T.OAK_PLANK, T.BOOKSHELF);
fTB(B.TNT, T.TNT_TOP, T.TNT_SIDE);
f1(B.SPONGE, T.SPONGE);
fTB(B.HAY_BALE, T.HAY_TOP, T.HAY_SIDE);
fTB(B.MELON, T.MELON_TOP, T.MELON_SIDE);
fTB(B.PUMPKIN, T.PUMPKIN_TOP, T.PUMPKIN_SIDE);
f1(B.NETHERRACK, T.NETHER); f1(B.SOUL_SAND, T.SOUL);
f1(B.GLOWSTONE, T.GLOW); f1(B.NETHER_BRICK, T.NBRICK);
f1(B.MAGMA, T.MAGMA); f1(B.END_STONE, T.ENDSTONE);
f1(B.PURPUR, T.PURPUR);
f1(B.COPPER_BLOCK, T.COPPER); f1(B.WEATHERED_COPPER, T.W_COPPER);
f1(B.PACKED_ICE, T.PACKED_ICE);
fTB(B.BONE_BLOCK, T.BONE_TOP, T.BONE_SIDE);

// ========= 追加ブロックのスロット割当・面マッピング =========
let _ns = 119;
const _extraSlots = {};
EXTRA.forEach(e => {
    const id = e[0], tt = e[4];
    if (tt === 'LG') {
        _extraSlots[id] = [_ns++, _ns++];
        F[id] = { top: _extraSlots[id][1], bottom: _extraSlots[id][1], side: _extraSlots[id][0] };
    } else {
        _extraSlots[id] = [_ns++];
        F[id] = { top: _extraSlots[id][0], bottom: _extraSlots[id][0], side: _extraSlots[id][0] };
    }
});

// ========= ユーティリティ =========
function hash(x,y,s){const n=Math.sin(x*127.1+y*311.7+s*43758.5453)*43758.5453;return n-Math.floor(n);}
function px(c,ox,oy,x,y,r,g,b){c.fillStyle=`rgb(${r|0},${g|0},${b|0})`;c.fillRect(ox+x,oy+y,1,1);}
function pxa(c,ox,oy,x,y,r,g,b,a){c.fillStyle=`rgba(${r|0},${g|0},${b|0},${a})`;c.fillRect(ox+x,oy+y,1,1);}
function clr(c,slot){const{x,y}=off(slot);c.clearRect(x,y,TL,TL);}
function off(s){return{x:(s%COLS)*TL,y:Math.floor(s/COLS)*TL};}

// ========= 汎用描画関数 =========
function drawSolid(c,slot,r,g,b,v,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd);px(c,ox,oy,x,y,r+(h-.5)*v,g+(h-.5)*v,b+(h-.5)*v);
    }
}
function drawWool(c,slot,r,g,b,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),fl=Math.sin(x*1.3+h*3)*Math.cos(y*1.1+h*2);
        px(c,ox,oy,x,y,r+fl*10+(h-.5)*18,g+fl*6+(h-.5)*12,b+fl*4+(h-.5)*10);
    }
}
function drawConcrete(c,slot,r,g,b,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd);px(c,ox,oy,x,y,r+(h-.5)*8,g+(h-.5)*8,b+(h-.5)*8);
    }
}
function drawBark(c,slot,r,g,b,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),st=Math.sin(x*1.8+hash(x,0,sd+.5)*3)*.5+.5;
        px(c,ox,oy,x,y,r+st*20+(h-.5)*18,g+st*14+(h-.5)*12,b+st*8+(h-.5)*8);
    }
}
function drawRings(c,slot,r,g,b,sd){
    const{x:ox,y:oy}=off(slot);const cx=8,cy=8;
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const d=Math.sqrt((x-cx)**2+(y-cy)**2),ri=Math.sin(d*1.8)*.5+.5,h=hash(x,y,sd);
        px(c,ox,oy,x,y,r+ri*25+(h-.5)*14,g+ri*18+(h-.5)*10,b+ri*10+(h-.5)*8);
    }
}
function drawPlank(c,slot,r,g,b,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),pe=y%4===0,bs=hash(0,Math.floor(y/4),sd+.5)*12-6;
        let cr=r+bs+(h-.5)*14,cg=g+bs*.7+(h-.5)*10,cb=b+bs*.4+(h-.5)*8;
        if(pe){cr-=18;cg-=14;cb-=10;}px(c,ox,oy,x,y,cr,cg,cb);
    }
}
function drawOre(c,slot,or,og,ob,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),h2=hash(x*2+1,y*2+1,sd+.5);
        let r=120+(h-.5)*25,g=120+(h-.5)*25,b=122+(h-.5)*25;
        if(h2>.78){r=or+(h-.5)*20;g=og+(h-.5)*20;b=ob+(h-.5)*20;}
        px(c,ox,oy,x,y,r,g,b);
    }
}
function drawGem(c,slot,r,g,b,hr,hg,hb,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),h2=hash(x+3,y+7,sd+.5);
        let cr=r+(h-.5)*25,cg=g+(h-.5)*25,cb=b+(h-.5)*25;
        if(h2>.82){cr+=hr;cg+=hg;cb+=hb;}if(h2<.08){cr-=20;cg-=20;cb-=20;}
        if(x===0||x===15||y===0||y===15){cr-=15;cg-=15;cb-=15;}
        px(c,ox,oy,x,y,cr,cg,cb);
    }
}
function drawBrickPat(c,slot,br,bg,bb,mr,mg,mb,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),row=Math.floor(y/4),oset=(row%2)*4;
        if(y%4===0||(x+oset)%8===0)px(c,ox,oy,x,y,mr+(h-.5)*12,mg+(h-.5)*10,mb+(h-.5)*8);
        else px(c,ox,oy,x,y,br+(h-.5)*30,bg+(h-.5)*20,bb+(h-.5)*16);
    }
}

// ========= カスタムテクスチャ =========
function drawGrassTop(c){
    const{x:ox,y:oy}=off(T.GRASS_TOP);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,1);const v=h<.3?[68,124,28]:h<.6?[89,155,42]:h<.85?[96,165,48]:[72,132,30];
        px(c,ox,oy,x,y,v[0],v[1],v[2]);
    }
}
function drawGrassSide(c){
    const{x:ox,y:oy}=off(T.GRASS_SIDE);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,2);let r,g,b;
        if(y<3){r=78+(h-.5)*20;g=140+(h-.5)*30;b=35+(h-.5)*14;}
        else{r=130+(h-.5)*24;g=92+(h-.5)*18;b=48+(h-.5)*12;}
        px(c,ox,oy,x,y,r,g,b);
    }
}
function drawLeaf(c,slot,r,g,b,sd){
    clr(c,slot);
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),h2=hash(x+5,y+5,sd+.5);
        if(h2<.18) continue; // 透過ピクセル（穴）
        if(h2<.25) pxa(c,ox,oy,x,y,r*.4,g*.4,b*.4,0.7);
        else{const m=.7+h*.6;px(c,ox,oy,x,y,r*m,g*m,b*m);}
    }
}
function drawGlass(c){
    clr(c,T.GLASS);
    const{x:ox,y:oy}=off(T.GLASS);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,15);
        if(x<1||x>14||y<1||y>14) px(c,ox,oy,x,y,160,190,210);
        else pxa(c,ox,oy,x,y,200+h*20|0,225+h*12|0,240+h*8|0,0.3);
    }
}
function drawWater(c){
    const{x:ox,y:oy}=off(T.WATER);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,16),w=Math.sin(x*.6+y*.4)*.5+.5;
        px(c,ox,oy,x,y,30+w*15+(h-.5)*12,80+w*20+(h-.5)*14,180+w*25+(h-.5)*16);
    }
}
function drawIce(c){
    clr(c,T.ICE);
    const{x:ox,y:oy}=off(T.ICE);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,26),cr=Math.sin(x*2.1+y*.7+hash(x,0,26.5)*5);
        let r=145+(h-.5)*18,g=195+(h-.5)*16,b=230+(h-.5)*14;
        if(Math.abs(cr)<.12){r+=20;g+=15;b+=10;}
        pxa(c,ox,oy,x,y,Math.min(255,r),Math.min(255,g),Math.min(255,b),0.8);
    }
}
function drawCobbleTex(c,slot,sd,mossChance){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),h2=hash(Math.floor(x/3),Math.floor(y/3),sd+.5);
        let base=100+h2*40+(h-.5)*18;
        if((x%4===0||y%4===0)&&hash(x,y,sd+.8)<.5)base-=25;
        if(mossChance&&hash(x*.7,y*.7,sd+.9)>.55)
            px(c,ox,oy,x,y,55+(h-.5)*16,base*.6+40,35+(h-.5)*10);
        else px(c,ox,oy,x,y,base,base,base+2);
    }
}
function drawStoneBrick(c){
    const{x:ox,y:oy}=off(T.STONE_BRICK);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,21);let base=130+(h-.5)*22;
        if(y%8===0||((x+Math.floor(y/8)*4)%8===0))base-=30;
        px(c,ox,oy,x,y,base,base,base+2);
    }
}
function drawBirchBark(c){
    const{x:ox,y:oy}=off(T.BIRCH_BARK);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,27);
        if(hash(x*.5,Math.floor(y/3),27.5)>.78)px(c,ox,oy,x,y,50+(h-.5)*16,48+(h-.5)*14,45+(h-.5)*12);
        else px(c,ox,oy,x,y,210+(h-.5)*14,205+(h-.5)*12,192+(h-.5)*10);
    }
}
function drawCraftTop(c){
    const{x:ox,y:oy}=off(T.CRAFT_TOP);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,92);
        if(x%4===0||y%4===0)px(c,ox,oy,x,y,95+(h-.5)*10,70+(h-.5)*8,38+(h-.5)*6);
        else px(c,ox,oy,x,y,165+(h-.5)*14,125+(h-.5)*10,72+(h-.5)*8);
    }
}
function drawFurnFront(c){
    const{x:ox,y:oy}=off(T.FURN_FRONT);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,96);
        if(x>4&&x<11&&y>6&&y<14)px(c,ox,oy,x,y,30+(h-.5)*12,28+(h-.5)*10,25+(h-.5)*8);
        else px(c,ox,oy,x,y,130+(h-.5)*22,130+(h-.5)*22,132+(h-.5)*22);
    }
}
function drawBookshelf(c){
    const{x:ox,y:oy}=off(T.BOOKSHELF);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,97);
        if(y<2||y>13)px(c,ox,oy,x,y,170+(h-.5)*14,130+(h-.5)*10,78+(h-.5)*8);
        else if(x%4===0)px(c,ox,oy,x,y,80+(h-.5)*12,60+(h-.5)*10,35+(h-.5)*8);
        else{const bc=hash(Math.floor(x/4),Math.floor(y/7),97.5);
            if(bc<.25)px(c,ox,oy,x,y,140+(h-.5)*16,40+(h-.5)*12,35+(h-.5)*10);
            else if(bc<.5)px(c,ox,oy,x,y,40+(h-.5)*12,100+(h-.5)*16,40+(h-.5)*10);
            else if(bc<.75)px(c,ox,oy,x,y,45+(h-.5)*12,42+(h-.5)*10,140+(h-.5)*16);
            else px(c,ox,oy,x,y,180+(h-.5)*14,160+(h-.5)*12,40+(h-.5)*10);
        }
    }
}
function drawTntSide(c){
    const{x:ox,y:oy}=off(T.TNT_SIDE);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,99);
        if(y<3||y>12)px(c,ox,oy,x,y,165+(h-.5)*14,160+(h-.5)*12,145+(h-.5)*10);
        else px(c,ox,oy,x,y,200+(h-.5)*20,50+(h-.5)*14,40+(h-.5)*12);
    }
}
function drawStripes(c,slot,r1,g1,b1,r2,g2,b2,sd){
    const{x:ox,y:oy}=off(slot);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,sd),stripe=Math.floor(x/4)%2===0;
        if(stripe)px(c,ox,oy,x,y,r1+(h-.5)*16,g1+(h-.5)*12,b1+(h-.5)*10);
        else px(c,ox,oy,x,y,r2+(h-.5)*16,g2+(h-.5)*12,b2+(h-.5)*10);
    }
}
function drawMagma(c){
    const{x:ox,y:oy}=off(T.MAGMA);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,111),cr=Math.sin(x*1.5+y*1.2+h*4)*.5+.5;
        if(cr>.65)px(c,ox,oy,x,y,220+(h-.5)*20,120+(h-.5)*16,20+(h-.5)*10);
        else px(c,ox,oy,x,y,60+(h-.5)*16,20+(h-.5)*10,15+(h-.5)*8);
    }
}
function drawGlow(c){
    const{x:ox,y:oy}=off(T.GLOW);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,109),h2=hash(x+3,y+3,109.5);
        px(c,ox,oy,x,y,225+(h-.5)*20,195+(h2-.5)*30,80+(h-.5)*40);
    }
}

// ========= アトラス生成 =========
let atlasCanvas = null;

export function createTextureAtlas(){
    const cv = document.createElement('canvas');
    cv.width = TL*COLS; cv.height = TL*ROWS;
    const c = cv.getContext('2d');
    c.fillStyle='#f0f'; c.fillRect(0,0,cv.width,cv.height);

    // カスタム
    drawGrassTop(c); drawGrassSide(c);
    drawGlass(c); drawWater(c); drawIce(c); drawStoneBrick(c); drawBirchBark(c);
    drawCobbleTex(c,T.COBBLE,14,false); drawCobbleTex(c,T.MOSSY_COBBLE,22,true);
    drawLeaf(c,T.OAK_LEAF,50,130,38,9); drawLeaf(c,T.BIRCH_LEAF,78,160,55,33);
    drawCraftTop(c); drawFurnFront(c); drawBookshelf(c); drawTntSide(c);
    drawMagma(c); drawGlow(c);

    // ソリッド
    const solids = [
        [T.DIRT,132,94,50,28],[T.STONE,128,128,130,25],[T.SAND,215,195,130,24],
        [T.SNOW,240,240,244,14],[T.GRAVEL,120,118,116,22],[T.CLAY,155,158,170,20],
        [T.GRANITE,148,108,98,22],[T.P_GRANITE,160,115,105,14],
        [T.DIORITE,175,175,178,22],[T.P_DIORITE,190,190,192,14],
        [T.ANDESITE,132,132,130,20],[T.P_ANDESITE,145,145,143,14],
        [T.SSTONE_TOP,210,195,140,16],[T.TERRA,152,94,68,18],
        [T.TERRA_R,143,62,47,16],[T.TERRA_O,162,84,38,16],[T.TERRA_BR,76,50,36,14],
        [T.OBSIDIAN,15,10,25,12],[T.SM_QUARTZ,230,225,218,10],
        [T.PRISMARINE,75,125,115,20],[T.D_PRISMARINE,52,90,75,18],
        [T.MOSS,78,120,50,22],[T.SPONGE,195,192,74,20],
        [T.NETHER,100,38,38,22],[T.SOUL,81,62,50,18],[T.NBRICK,44,22,26,16],
        [T.ENDSTONE,220,222,165,18],[T.PURPUR,165,120,165,16],
        [T.COPPER,190,108,72,20],[T.W_COPPER,108,152,110,20],
        [T.PACKED_ICE,145,180,218,16],[T.FURN_TOP,130,130,130,22],
        [T.FURN_SIDE,130,130,132,22],[T.TNT_TOP,165,160,145,16],
        [T.QUARTZ_TOP,235,230,222,10],[T.BONE_TOP,210,205,180,14],
    ];
    let sd=100;
    solids.forEach(([s,r,g,b,v])=>drawSolid(c,s,r,g,b,v,sd++));

    // ストライプ系
    drawStripes(c,T.SSTONE_SIDE,200,185,130,210,195,140,200);
    drawStripes(c,T.HAY_TOP,185,170,60,175,160,50,201);
    drawStripes(c,T.HAY_SIDE,185,170,60,160,145,45,202);
    drawStripes(c,T.MELON_SIDE,100,140,28,85,125,22,203);
    drawStripes(c,T.PUMPKIN_SIDE,200,135,28,180,120,22,204);
    drawStripes(c,T.QUARTZ_SIDE,230,225,218,222,218,210,205);
    drawStripes(c,T.BONE_SIDE,210,205,180,198,192,168,206);

    drawSolid(c,T.MELON_TOP,110,145,30,18,207);
    drawSolid(c,T.PUMPKIN_TOP,180,130,25,16,208);
    drawSolid(c,T.CRAFT_SIDE,130,92,48,18,209);

    // 岩盤
    const{x:bx,y:by}=off(T.BEDROCK);
    for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
        const h=hash(x,y,12),h2=hash(x+4,y+4,12.5);
        let base=35+h*25;if(h2<.15)base+=20;if(h2>.85)base-=10;
        px(c,bx,by,x,y,base,base,base);
    }

    // 樹皮・年輪・板材
    drawBark(c,T.OAK_BARK,80,56,28,7); drawRings(c,T.OAK_RING,150,110,60,8);
    drawPlank(c,T.OAK_PLANK,170,130,78,13);
    drawRings(c,T.BIRCH_RING,185,175,140,28); drawPlank(c,T.BIRCH_PLANK,200,188,148,29);
    drawBark(c,T.SPRUCE_BARK,52,38,20,30); drawRings(c,T.SPRUCE_RING,95,72,38,31);
    drawPlank(c,T.SPRUCE_PLANK,115,86,48,32);
    drawBark(c,T.JUNGLE_BARK,86,68,28,43); drawRings(c,T.JUNGLE_RING,140,105,55,44);
    drawPlank(c,T.JUNGLE_PLANK,160,115,72,45);
    drawBark(c,T.ACACIA_BARK,110,90,50,46); drawRings(c,T.ACACIA_RING,155,95,50,47);
    drawPlank(c,T.ACACIA_PLANK,168,90,50,48);
    drawBark(c,T.DOAK_BARK,60,42,20,49); drawRings(c,T.DOAK_RING,80,58,30,50);
    drawPlank(c,T.DOAK_PLANK,72,46,22,51);

    // 鉱石
    drawOre(c,T.COAL_ORE,40,40,40,52); drawOre(c,T.IRON_ORE,200,170,150,53);
    drawOre(c,T.GOLD_ORE,250,210,60,54); drawOre(c,T.DIAMOND_ORE,80,220,215,55);
    drawOre(c,T.EMERALD_ORE,60,195,85,56); drawOre(c,T.REDSTONE_ORE,190,40,40,57);
    drawOre(c,T.LAPIS_ORE,50,70,175,58);

    // 宝石ブロック
    drawGem(c,T.GOLD,220,190,40,25,20,10,34); drawGem(c,T.IRON,190,190,190,20,20,20,35);
    drawGem(c,T.DIAMOND,75,210,205,15,25,25,36); drawGem(c,T.EMERALD,45,180,72,12,30,15,37.1);
    drawGem(c,T.LAPIS,35,58,165,10,15,30,38.1); drawGem(c,T.REDSTONE,180,25,20,25,10,8,39.1);

    // レンガ
    drawBrickPat(c,T.BRICK,155,75,55,185,180,170,20);
    drawBrickPat(c,T.NBRICK,44,22,26,55,30,35,110.5);

    // 羊毛16色
    const wools=[[T.W_WHITE,232,232,232],[T.W_RED,175,35,30],[T.W_ORANGE,235,140,40],
        [T.W_YELLOW,250,220,50],[T.W_LIME,110,200,40],[T.W_GREEN,55,130,40],
        [T.W_CYAN,20,150,145],[T.W_LBLUE,100,170,230],[T.W_BLUE,45,55,175],
        [T.W_PURPLE,115,50,165],[T.W_MAGENTA,185,55,130],[T.W_PINK,240,145,165],
        [T.W_BROWN,100,65,32],[T.W_BLACK,25,25,25],[T.W_GRAY,75,75,75],[T.W_LGRAY,160,160,160]];
    sd=300; wools.forEach(([s,r,g,b])=>drawWool(c,s,r,g,b,sd++));

    // コンクリ8色
    const concs=[[T.C_WHITE,210,212,215],[T.C_RED,145,35,30],[T.C_ORANGE,225,100,20],
        [T.C_YELLOW,240,210,50],[T.C_GREEN,60,130,50],[T.C_BLUE,40,55,155],
        [T.C_PURPLE,100,35,145],[T.C_BLACK,30,30,33]];
    sd=400; concs.forEach(([s,r,g,b])=>drawConcrete(c,s,r,g,b,sd++));

    // ========= 追加ブロック描画 =========
    let es = 600;
    EXTRA.forEach(e => {
        const [id,,, [r,g,b], tt,, ext] = e;
        const s = _extraSlots[id];
        switch(tt) {
            case 'S': drawSolid(c,s[0],r,g,b,20,es++); break;
            case 'M': { // smooth
                const{x:ox,y:oy}=off(s[0]);
                for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
                    const h=hash(x,y,es);px(c,ox,oy,x,y,r+(h-.5)*10,g+(h-.5)*10,b+(h-.5)*10);}
                es++; break; }
            case 'C': drawConcrete(c,s[0],r,g,b,es++); break;
            case 'W': drawWool(c,s[0],r,g,b,es++); break;
            case 'P': drawPlank(c,s[0],r,g,b,es++); break;
            case 'O': drawOre(c,s[0],r,g,b,es++); break;
            case 'G': drawGem(c,s[0],r,g,b,20,20,20,es++); break;
            case 'BR': drawBrickPat(c,s[0],r,g,b,ext[0],ext[1],ext[2],es++); break;
            case 'LF': drawLeaf(c,s[0],r,g,b,es++); break;
            case 'CB': drawCobbleTex(c,s[0],es++,false); break;
            case 'GL': { // tinted glass
                clr(c,s[0]);
                const{x:ox,y:oy}=off(s[0]);
                for(let y=0;y<TL;y++)for(let x=0;x<TL;x++){
                    const h=hash(x,y,es);
                    if(x<1||x>14||y<1||y>14) px(c,ox,oy,x,y,r*.7,g*.7,b*.7);
                    else pxa(c,ox,oy,x,y,r+(h-.5)*20|0,g+(h-.5)*20|0,b+(h-.5)*20|0,0.4);}
                es++; break; }
            case 'LG': {
                drawBark(c,s[0],ext.bark[0],ext.bark[1],ext.bark[2],es++);
                drawRings(c,s[1],ext.ring[0],ext.ring[1],ext.ring[2],es++);
                break; }
            default: drawSolid(c,s[0],r,g,b,20,es++); break;
        }
    });

    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter=THREE.NearestFilter; tex.minFilter=THREE.NearestFilter;
    tex.generateMipmaps=false; tex.colorSpace=THREE.SRGBColorSpace;
    atlasCanvas = cv;
    return tex;
}

// ========= アイソメトリック3Dプレビュー =========
const previewCache = new Map();

function slotSrc(slot) {
    return { x: (slot % COLS) * TL, y: Math.floor(slot / COLS) * TL };
}

export function getBlockPreviewURL(blockType) {
    if (previewCache.has(blockType)) return previewCache.get(blockType);
    if (!atlasCanvas) return '';
    const m = F[blockType]; if (!m) return '';

    const S = TL; // 16
    const cv = document.createElement('canvas');
    cv.width = 32; cv.height = 32;
    const ctx = cv.getContext('2d');

    const topSrc = slotSrc(m.top);
    const sideSrc = slotSrc(m.side);

    // 左面（影側）: (0,8)→(16,16)→(16,32)→(0,24)
    ctx.save();
    ctx.setTransform(1, 0.5, 0, 1, 0, 8);
    ctx.drawImage(atlasCanvas, sideSrc.x, sideSrc.y, S, S, 0, 0, S, S);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, S, S);
    ctx.restore();

    // 右面（光側）: (16,16)→(32,8)→(32,24)→(16,32)
    ctx.save();
    ctx.setTransform(1, -0.5, 0, 1, 16, 16);
    ctx.drawImage(atlasCanvas, sideSrc.x, sideSrc.y, S, S, 0, 0, S, S);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 0, S, S);
    ctx.restore();

    // 上面: (0,8)→(16,0)→(32,8)→(16,16)
    ctx.save();
    ctx.setTransform(1, 0.5, -1, 0.5, 16, 0);
    ctx.drawImage(atlasCanvas, topSrc.x, topSrc.y, S, S, 0, 0, S, S);
    ctx.restore();

    const url = cv.toDataURL();
    previewCache.set(blockType, url);
    return url;
}

// ========= UV座標 =========
export function getBlockFaceUVs(blockType,faceDir){
    const m=F[blockType]; if(!m)return getSlotUVs(T.STONE);
    const s=faceDir===0?m.top:faceDir===1?m.bottom:m.side;
    return getSlotUVs(s);
}
function getSlotUVs(s){
    const col=s%COLS,row=Math.floor(s/COLS);
    return{u0:col/COLS,v0:1-(row+1)/ROWS,u1:(col+1)/COLS,v1:1-row/ROWS};
}
