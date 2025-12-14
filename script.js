const HABITS = ["water","gym","study","coding","diet","discipline","screen"];
const STORAGE = "habitData";
const GOAL_KEY = "annualGoal";

let selectedDate = today();
let dChart, wChart, mChart;

function today() {
  return new Date().toISOString().split("T")[0];
}

function load() {
  return JSON.parse(localStorage.getItem(STORAGE)) || {};
}

function save(data) {
  localStorage.setItem(STORAGE, JSON.stringify(data));
}

// Attach change event to checkboxes
HABITS.forEach(h => {
  document.getElementById(h).addEventListener("change", saveToday);
});

function saveToday() {
  const data = load();
  if(!data[selectedDate]) data[selectedDate] = {habits:{}, prod:0};

  let done = 0;
  HABITS.forEach(h => {
    const v = document.getElementById(h).checked;
    data[selectedDate].habits[h] = v;
    if(v) done++;
  });

  data[selectedDate].prod = done; // store raw completed tasks
  save(data);
  updateUI();
}

function updateUI() {
  const data = load();
  const d = data[selectedDate] || {habits:{}, prod:0};

  // Checkbox status
  HABITS.forEach(h => {
    document.getElementById(h).checked = d.habits[h] || false;
  });

  // Daily productivity % for today
  const dailyProd = Math.round(d.prod / HABITS.length * 100);
  productivityValue.innerText = dailyProd + "%";

  message.innerText = 
    dailyProd < 40 ? "Reset & try again" :
    dailyProd < 70 ? "Good progress" :
    "Elite day 👑";

  perfect.style.display = dailyProd === 100 ? "block" : "none";

  streakCalc(data);
  drawCharts(data);
  renderCalendar(data);
}

// ===== STREAK + ANNUAL GOAL =====
function streakCalc(data) {
  let s = 0;
  let dt = new Date(today());

  while(true) {
    let k = dt.toISOString().split("T")[0];
    if(data[k]?.prod === HABITS.length) { // full tasks done
      s++; dt.setDate(dt.getDate()-1);
    } else break;
  }

  streak.innerText = s;
  updateAnnualGoal(data);
}

// ===== Annual Goal Calculation (upper meter) =====
function updateAnnualGoal(data) {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  let completedTasks = 0;
  let totalTasksYear = HABITS.length * ((now - startOfYear)/(1000*60*60*24) +1);

  Object.keys(data).forEach(date => {
    const d = data[date];
    completedTasks += d.prod || 0;
  });

  let annualPercent = (completedTasks / totalTasksYear) * 100;
  if(annualPercent > 100) annualPercent = 100;
  annualPercent = annualPercent.toFixed(1);

  localStorage.setItem(GOAL_KEY, annualPercent);
  renderGoalProgress();
}

function renderGoalProgress() {
  const g = localStorage.getItem(GOAL_KEY) || 0;
  goalPercent.innerText = g + "%";
  goalSlider.value = g;
}

// ===== CHARTS =====
function drawCharts(data) {
  const commonOptions = {
    responsive:true,
    cutout:"70%",
    animation:{
      animateRotate:true,
      duration:400
    },
    plugins:{
      legend:{ display:false }
    }
  };

  // Daily chart
  const t = Math.round((data[today()]?.prod || 0) / HABITS.length * 100);
  if(dChart) dChart.destroy();
  dChart = new Chart(dailyChart,{
    type:"doughnut",
    data:{datasets:[{data:[t,100-t],backgroundColor:["#9c27b0","#333"]}]},
    options: commonOptions
  });

  // Weekly chart
  let sum = 0;
  for(let i=0;i<7;i++){
    let dt = new Date(today());
    dt.setDate(dt.getDate() - i);
    sum += data[dt.toISOString().split("T")[0]]?.prod || 0;
  }
  let w = Math.round((sum / (HABITS.length*7)) * 100);
  if(wChart) wChart.destroy();
  wChart = new Chart(weeklyChart,{
    type:"doughnut",
    data:{datasets:[{data:[w,100-w],backgroundColor:["#9c27b0","#333"]}]},
    options: commonOptions
  });

  // Monthly chart
  let now = new Date();
  let daysInMonth = new Date(now.getFullYear(), now.getMonth()+1,0).getDate();
  let msum = 0;
  for(let d=1; d<=daysInMonth; d++){
    let k = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    msum += data[k]?.prod || 0;
  }
  let m = Math.round((msum / (HABITS.length * daysInMonth)) * 100);
  if(mChart) mChart.destroy();
  mChart = new Chart(monthlyChart,{
    type:"doughnut",
    data:{datasets:[{data:[m,100-m],backgroundColor:["#9c27b0","#333"]}]},
    options: commonOptions
  });
}

// ===== CALENDAR (daily %) =====
function renderCalendar(data){
  const now = new Date();
  calTitle.innerText = now.toLocaleString("default",{month:"long"}) + " " + now.getFullYear();
  days.innerHTML="";

  const first = new Date(now.getFullYear(), now.getMonth(),1).getDay();
  const total = new Date(now.getFullYear(), now.getMonth()+1,0).getDate();

  for(let i=0;i<first;i++) days.innerHTML += "<div></div>";

  for(let d=1; d<=total; d++){
    let k = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    let p = data[k]?.prod ? Math.round(data[k].prod / HABITS.length * 100) : 0;

    // Future dates blank
    if(k > today()) p = 0;

    let div = document.createElement("div");
    div.innerHTML=`<span>${d}</span><small>${p?p+"%":""}</small>`;

    if(k===today()) div.classList.add("today");
    if(p > 70) div.classList.add("high");
    else if(p > 30) div.classList.add("mid");
    else if(p>0) div.classList.add("low");

    div.onclick=()=>{selectedDate=k;updateUI();};
    days.appendChild(div);
  }
}

// ===== Reset Buttons =====
resetBtn.onclick=()=> {
  if(confirm("Reset today?")){
    const d = load();
    delete d[selectedDate];
    save(d);
    updateUI();
  }
};

goalReset.onclick=()=> {
  if(confirm("Reset annual goal?")){
    localStorage.setItem(GOAL_KEY, 0);
    goalSlider.value = 0;
    goalPercent.innerText = "0%";
  }
};

updateUI();
