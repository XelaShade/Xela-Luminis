const $=id=>document.getElementById(id)
const eyeGuide=[["Hyur","Male","Midlander",1,"11","01","01"],["Hyur","Male","Midlander",2,"11","01","01"],["Hyur","Male","Midlander",3,"11","01","01"],["Hyur","Male","Midlander",4,"12","01","01"],["Hyur","Male","Midlander",5,"11","01","01"],["Hyur","Male","Midlander",6,"11","01","01"],["Hyur","Male","Midlander",7,"11","01","01"],["Hyur","Male","Highlander",1,"11","01","01"],["Hyur","Male","Highlander",2,"11","01","01"],["Hyur","Male","Highlander",3,"11","01","01"],["Hyur","Male","Highlander",4,"11","01","01"],["Elezen","Male","Wildwood",1,"09","01","01"],["Elezen","Male","Duskwight",1,"09","01","01"],["Elezen","Male","Wildwood",2,"09","01","01"],["Elezen","Male","Duskwight",2,"09","01","01"],["Elezen","Male","Wildwood",3,"09","01","01"],["Elezen","Male","Duskwight",3,"09","01","01"],["Elezen","Male","Wildwood",4,"09","01","01"],["Elezen","Male","Duskwight",4,"09","01","01"],["Miqo'te","Male","Seeker of the Sun",1,"02","01","01"],["Miqo'te","Male","Keeper of the Moon",1,"03","01","01"],["Miqo'te","Male","Seeker of the Sun",2,"02","01","01"],["Miqo'te","Male","Keeper of the Moon",2,"03","01","01"],["Miqo'te","Male","Seeker of the Sun",3,"02","01","01"],["Miqo'te","Male","Keeper of the Moon",3,"03","01","01"],["Miqo'te","Male","Seeker of the Sun",4,"02","01","01"],["Miqo'te","Male","Keeper of the Moon",4,"03","01","01"],["Roegadyn","Male","Sea Wolves",1,"09","01","01"],["Roegadyn","Male","Hellsguard",1,"09","01","01"],["Roegadyn","Male","Sea Wolves",2,"09","01","01"],["Roegadyn","Male","Hellsguard",2,"09","01","01"],["Roegadyn","Male","Sea Wolves",3,"09","01","01"],["Roegadyn","Male","Hellsguard",3,"09","01","01"],["Roegadyn","Male","Sea Wolves",4,"09","01","01"],["Roegadyn","Male","Hellsguard",4,"09","01","01"],["Lalafell","Male","Plainsfolk",1,"04","01","01"],["Lalafell","Male","Dunesfolk",1,"05","04","01"],["Lalafell","Male","Plainsfolk",2,"04","01","01"],["Lalafell","Male","Dunesfolk",2,"05","04","01"],["Lalafell","Male","Plainsfolk",3,"04","01","01"],["Lalafell","Male","Dunesfolk",3,"05","04","01"],["Lalafell","Male","Plainsfolk",4,"04","01","01"],["Lalafell","Male","Dunesfolk",4,"05","04","01"],["Hrothgar","Male","Helions",1,"06","06","06"],["Hrothgar","Male","The Lost",1,"07","06","06"],["Hrothgar","Male","Helions",2,"06","06","06"],["Hrothgar","Male","The Lost",2,"07","06","06"],["Hrothgar","Male","Helions",3,"06","06","06"],["Hrothgar","Male","The Lost",3,"07","06","06"],["Hrothgar","Male","Helions",4,"06","06","06"],["Hrothgar","Male","The Lost",4,"07","06","06"],["Hrothgar","Male","Helions",5,"06","06","06"],["Hrothgar","Male","The Lost",5,"07","06","06"],["Hrothgar","Male","Helions",6,"06","06","06"],["Hrothgar","Male","The Lost",6,"07","06","06"],["Hrothgar","Male","Helions",7,"06","06","06"],["Hrothgar","Male","The Lost",7,"07","06","06"],["Hrothgar","Male","Helions",8,"06","06","06"],["Hrothgar","Male","The Lost",8,"07","06","06"],["Au Ra","Male","Raen",1,"14","04","01"],["Au Ra","Male","Raen",2,"14","04","01"],["Au Ra","Male","Raen",3,"14","04","01"],["Au Ra","Male","Raen",4,"14","04","01"],["Au Ra","Male","Xaela",1,"14","04","01"],["Au Ra","Male","Xaela",2,"14","04","01"],["Au Ra","Male","Xaela",3,"14","04","01"],["Au Ra","Male","Xaela",4,"14","04","01"],["Viera","Male","Rava",1,"11","01","01"],["Viera","Male","Veena",1,"01","01","01"],["Viera","Male","Rava",2,"11","01","01"],["Viera","Male","Veena",2,"01","01","01"],["Viera","Male","Rava",3,"11","01","01"],["Viera","Male","Veena",3,"01","01","01"],["Viera","Male","Rava",4,"11","01","01"],["Viera","Male","Veena",4,"01","01","01"],["Hyur","Female","Midlander",1,"01","01","01"],["Hyur","Female","Midlander",2,"01","01","01"],["Hyur","Female","Midlander",3,"01","01","01"],["Hyur","Female","Midlander",4,"01","01","01"],["Hyur","Female","Midlander",5,"01","01","01"],["Hyur","Female","Highlander",1,"11","01","01"],["Hyur","Female","Highlander",2,"11","01","01"],["Hyur","Female","Highlander",3,"11","01","01"],["Hyur","Female","Highlander",4,"11","01","01"],["Elezen","Female","Wildwood",1,"09","01","01"],["Elezen","Female","Duskwight",1,"09","01","01"],["Elezen","Female","Wildwood",2,"09","01","01"],["Elezen","Female","Duskwight",2,"09","01","01"],["Elezen","Female","Wildwood",3,"09","01","01"],["Elezen","Female","Duskwight",3,"09","01","01"],["Elezen","Female","Wildwood",4,"09","01","01"],["Elezen","Female","Duskwight",4,"09","01","01"],["Miqo'te","Female","Seeker of the Sun",1,"02","01","01"],["Miqo'te","Female","Keeper of the Moon",1,"03","01","01"],["Miqo'te","Female","Seeker of the Sun",2,"02","01","01"],["Miqo'te","Female","Keeper of the Moon",2,"03","01","01"],["Miqo'te","Female","Seeker of the Sun",3,"02","01","01"],["Miqo'te","Female","Keeper of the Moon",3,"03","01","01"],["Miqo'te","Female","Seeker of the Sun",4,"02","01","01"],["Miqo'te","Female","Keeper of the Moon",4,"03","01","01"],["Roegadyn","Female","Sea Wolves",1,"10","01","01"],["Roegadyn","Female","Hellsguard",1,"10","01","01"],["Roegadyn","Female","Sea Wolves",2,"10","01","01"],["Roegadyn","Female","Hellsguard",2,"10","01","01"],["Roegadyn","Female","Sea Wolves",3,"10","01","01"],["Roegadyn","Female","Hellsguard",3,"10","01","01"],["Roegadyn","Female","Sea Wolves",4,"10","01","01"],["Roegadyn","Female","Hellsguard",4,"10","01","01"],["Lalafell","Female","Plainsfolk",1,"04","01","01"],["Lalafell","Female","Dunesfolk",1,"05","04","01"],["Lalafell","Female","Plainsfolk",2,"04","01","01"],["Lalafell","Female","Dunesfolk",2,"05","04","01"],["Lalafell","Female","Plainsfolk",3,"04","01","01"],["Lalafell","Female","Dunesfolk",3,"05","04","01"],["Lalafell","Female","Plainsfolk",4,"04","01","01"],["Lalafell","Female","Dunesfolk",4,"05","04","01"],["Au Ra","Female","Raen",1,"10","01","01"],["Au Ra","Female","Raen",2,"10","01","01"],["Au Ra","Female","Raen",3,"10","01","01"],["Au Ra","Female","Raen",4,"10","01","01"],["Au Ra","Female","Xaela",1,"10","01","01"],["Au Ra","Female","Xaela",2,"10","01","01"],["Au Ra","Female","Xaela",3,"10","01","01"],["Au Ra","Female","Xaela",4,"10","01","01"],["Hrothgar","Female","Helions",1,"06","06","06"],["Hrothgar","Female","The Lost",1,"07","06","06"],["Hrothgar","Female","Helions",2,"06","06","06"],["Hrothgar","Female","The Lost",2,"07","06","06"],["Hrothgar","Female","Helions",3,"06","06","06"],["Hrothgar","Female","The Lost",3,"07","06","06"],["Hrothgar","Female","Helions",4,"06","06","06"],["Hrothgar","Female","The Lost",4,"07","06","06"],["Viera","Female","Rava",1,"01","01","01"],["Viera","Female","Rava",2,"01","01","01"],["Viera","Female","Rava",3,"01","01","01"],["Viera","Female","Rava",4,"01","01","01"],["Viera","Female","Veena",1,"12","01","01"],["Viera","Female","Veena",2,"12","01","01"],["Viera","Female","Veena",3,"12","01","01"],["Viera","Female","Veena",4,"12","01","01"]]
const faceFields=['race','gender','clan','faceNumber']
const raceCodes={Midlander:1,Highlander:3,Elezen:5,"Miqo'te":7,Roegadyn:9,Lalafell:11,'Au Ra':13,Hrothgar:15,Viera:17}
function faceCode([race,gender,clan,number]){
 const code=raceCodes[race==='Hyur'?clan:race]+Number(gender==='Female')
 const second=['Duskwight','Keeper of the Moon','Hellsguard','Dunesfolk','Xaela','The Lost','Veena'].includes(clan)
 return 'c'+String(code).padStart(2,'0')+'01f'+String(Number(number)+(second?100:0)).padStart(4,'0')
}
const byCode=new Map(eyeGuide.map(row=>[faceCode(row),row]))
let guideRows=eyeGuide,guideCallback=null,chosenCode='',currentRow
function showPaths(){
 let candidates=guideRows
 for(const [i,id] of faceFields.entries()){
  const picker=$(id),old=picker.value,values=[...new Set(candidates.map(row=>String(row[i])))]
  picker.replaceChildren(...values.map(value=>new Option(value,value)))
  picker.value=values.includes(old)?old:values[0]
  picker.disabled=values.length===1
  picker.onchange=()=>{
   showPaths()
   chosenCode=currentRow.code||faceCode(currentRow)
   $('faceNote').textContent=guideRows===eyeGuide?'Choose a face for the texture path guide.':'Only faces included in this pack are shown.'
   return guideCallback?.(chosenCode)
  }
  candidates=candidates.filter(row=>String(row[i])===picker.value)
 }
 currentRow=candidates[0]
 const box=$('guidePaths')
 box.replaceChildren()
 if(currentRow.code){$('lookup').hidden=true;return currentRow}
 $('lookup').hidden=false
 for(const [i,kind] of ['base','norm','mask'].entries()){
  const label=document.createElement('label'),field=document.createElement('input')
  label.textContent=['Base','Normal','Mask'][i]
  field.readOnly=true;field.value='chara/common/texture/eye/eye'+currentRow[4+i]+'_'+kind+'.tex'
  field.onclick=field.onfocus=()=>field.select()
  label.append(field);box.append(label)
 }
 return currentRow
}
function setFaces(ids,callback,show=false){
 guideCallback=callback
 const codes=[...new Set(ids)]
 guideRows=codes.length?codes.map(code=>byCode.get(code)||Object.assign(['Custom','Custom','Custom',code],{code})):eyeGuide
 $('character').hidden=!codes.length&&!show
 const preferred=chosenCode&&guideRows.find(r=>(r.code||faceCode(r))===chosenCode)
 const row=preferred||guideRows[0]
 for(const [i,id] of faceFields.entries()){
  $(id).replaceChildren(new Option(String(row[i]),String(row[i])))
  $(id).value=String(row[i])
 }
 showPaths()
 const warning=chosenCode&&!preferred&&codes.length
 $('faceNote').textContent=warning?'Your previous face is unavailable. Check the supported face shown above before exporting.':codes.length?'Only faces included in this pack are shown.':'Choose a face for the texture path guide.'
 return currentRow.code||faceCode(currentRow)
}
showPaths()
