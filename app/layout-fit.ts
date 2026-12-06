// Project board positions onto the felt for rendering. Move rules use board units.
export const BOARD_COLUMNS=5;
export const BOARD_ROWS=7;
export const BOARD_LAYERS=4;
export const BOARD_ASPECT=.57;
const BOARD_INSET=2;
const TILE_ASPECT=1.24;
const COLUMN_STEP=(100-2*BOARD_INSET)/BOARD_COLUMNS;
const ROW_STEP=(100-2*BOARD_INSET)/BOARD_ROWS;
const TILE_WIDTH=COLUMN_STEP*.95;
const TILE_HEIGHT=TILE_WIDTH*TILE_ASPECT*BOARD_ASPECT;
// Keep raised tile edges within their cells so neighboring taps stay independent.
const STACK_LIFT=(ROW_STEP-TILE_HEIGHT)/BOARD_LAYERS;
const STACK_SHIFT=(COLUMN_STEP-TILE_WIDTH)/BOARD_LAYERS;

export function tileBounds({x,y,z}:{x:number,y:number,z:number}){
 return {left:x*COLUMN_STEP+BOARD_INSET+z*STACK_SHIFT,top:y*ROW_STEP+BOARD_INSET-z*STACK_LIFT,width:TILE_WIDTH,height:TILE_HEIGHT};
}

export function fitTable(width:number,height:number){
 const boardWidth=Math.max(0,Math.min(width,height*BOARD_ASPECT,440));
 return {boardWidth,tileWidth:boardWidth*TILE_WIDTH/100};
}

const SLOT_ASPECT=1.24;
const SLOT_FROM_TILE=.7;
const SLOT_MAX_PX=62;

/** Rack slots track board tiles, but never grow taller than the work-area row. */
export function fitSlotWidth(tileWidth:number,rackInnerHeight:number){
 const preferred=Math.min(Math.max(0,tileWidth)*SLOT_FROM_TILE,SLOT_MAX_PX);
 if(!(rackInnerHeight>0))return preferred;
 return Math.max(0,Math.min(preferred,rackInnerHeight/SLOT_ASPECT));
}
