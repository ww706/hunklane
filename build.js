const fs=require('node:fs');
const read=name=>fs.readFileSync(require('node:path').join(__dirname,name),'utf8');
const html=read('index.html')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace('<script src="core.js"></script>',()=>'<script>'+read('core.js')+'</script>')
 .replace('<script src="app.js"></script>',()=>'<script>'+read('app.js')+'</script>');
fs.writeFileSync('Hunklane.html',html+'\n<!--\n'+read('LICENSE')+'-->\n',{flag:'wx'});

