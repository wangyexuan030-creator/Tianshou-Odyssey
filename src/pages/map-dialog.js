// Non-modal dialogs confined to the map region, leaving the board shell interactive.
export function mountMapDialog(container,dialog){
 const region=container.querySelector('.board-worlds');
 const layer=document.createElement('div');layer.className='map-dialog-layer';layer.hidden=true;
 (region||container).append(layer);layer.append(dialog);
 const close=()=>{if(!dialog.open)layer.hidden=true;};dialog.addEventListener('close',close);
 return {layer,show(){layer.hidden=false;if(!dialog.open)dialog.show();},destroy(){dialog.removeEventListener('close',close);dialog.close();layer.remove();}};
}

