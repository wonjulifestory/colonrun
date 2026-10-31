const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests/browser',outputDir:'D:/temp/colonrun-v16/results',fullyParallel:false,workers:1,timeout:30000,
 use:{baseURL:'http://127.0.0.1:8766',channel:'msedge',viewport:{width:390,height:844},serviceWorkers:'block'},
 webServer:{command:'node scripts/dev_server.mjs',url:'http://127.0.0.1:8766',reuseExistingServer:false},
 reporter:'list'
});
