const habitsContainer = document.getElementById('habitsContainer');
const habitInput = document.getElementById('habitInput');
const addHabitBtn = document.getElementById('addHabit');
const toggleTheme = document.getElementById('toggleTheme');
const globalChartCanvas = document.getElementById('globalChart');
const exportPDFBtn = document.getElementById('exportPDF');
const exportExcelBtn = document.getElementById('exportExcel');


const COLORS = ['#4caf50', '#ff9800', '#2196f3', '#e91e63', '#9c27b0'];

let data = JSON.parse(localStorage.getItem('habitData')) || [];
let darkMode = localStorage.getItem('darkMode') === 'true';
let globalChart;

if (darkMode) document.body.classList.add('dark');

toggleTheme.onclick = () => {
  document.body.classList.toggle('dark');
  localStorage.setItem('darkMode', document.body.classList.contains('dark'));
};

function getDaysInMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

function save() {
  localStorage.setItem('habitData', JSON.stringify(data));
}

addHabitBtn.onclick = () => {
  if (!habitInput.value.trim()) return;

  data.push({
    name: habitInput.value,
    color: COLORS[data.length % COLORS.length],
    days: Array(getDaysInMonth()).fill(false)
  });

  habitInput.value = '';
  save();
  render();
};

function render() {
  habitsContainer.innerHTML = '';

  let totalCompleted = 0;
  let totalDays = 0;

  data.forEach((habit, hIndex) => {
    const completed = habit.days.filter(d => d).length;
    const percent = Math.round((completed / habit.days.length) * 100);

    totalCompleted += completed;
    totalDays += habit.days.length;

    const habitDiv = document.createElement('div');
    habitDiv.className = 'habit';

    habitDiv.innerHTML = `
      <div class="habit-header">
        <h3 style="color:${habit.color}">${habit.name}</h3>
        <button class="delete" data-h="${hIndex}">🗑️</button>
      </div>

      <div class="days">
        ${habit.days.map((d, i) =>
          `<div class="day ${d ? 'active' : ''}"
                style="${d ? `background:${habit.color}` : ''}"
                data-h="${hIndex}" data-d="${i}">
            ${i + 1}
          </div>`
        ).join('')}
      </div>

      <div class="progress">📊 ${percent}% completado</div>

      <div class="chart-container">
        <canvas id="chart-${hIndex}"></canvas>
      </div>
    `;

    habitsContainer.appendChild(habitDiv);
    renderHabitChart(habit, hIndex);
  });

  renderGlobalChart(totalCompleted, totalDays);

  document.querySelectorAll('.day').forEach(day => {
    day.onclick = () => {
      data[day.dataset.h].days[day.dataset.d] =
        !data[day.dataset.h].days[day.dataset.d];
      save();
      render();
    };
  });

  document.querySelectorAll('.delete').forEach(btn => {
    btn.onclick = () => {
      data.splice(btn.dataset.h, 1);
      save();
      render();
    };
  });
}

function renderHabitChart(habit, index) {
  const ctx = document.getElementById(`chart-${index}`);
  if (!ctx) return;

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [
          habit.days.filter(d => d).length,
          habit.days.filter(d => !d).length
        ],
        backgroundColor: [habit.color, '#ccc']
      }]
    },
    options: {
      cutout: '65%',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } }
    }
  });
}

function renderGlobalChart(done, total) {
  if (globalChart) globalChart.destroy();

  globalChart = new Chart(globalChartCanvas, {
    type: 'doughnut',
    data: {
      labels: ['Completado', 'Pendiente'],
      datasets: [{
        data: [done, total - done],
        backgroundColor: ['#4caf50', '#ccc']
      }]
    },
    options: {
      cutout: '70%',
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

// PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js');
}

exportPDFBtn.onclick = () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
  
    // Título
    doc.setFontSize(18);
    doc.text('Reporte Mensual de Hábitos', 14, 20);
  
    // Fecha
    doc.setFontSize(11);
    const fecha = new Date().toLocaleDateString();
    doc.text(`Fecha de generación: ${fecha}`, 14, 28);
  
    // Tabla
    const tableData = data.map(habit => {
      const completed = habit.days.filter(d => d).length;
      const total = habit.days.length;
      const percent = Math.round((completed / total) * 100);
  
      return [
        habit.name,
        completed,
        total,
        `${percent}%`
      ];
    });
  
    doc.autoTable({
      startY: 35,
      head: [['Hábito', 'Completados', 'Total días', 'Cumplimiento']],
      body: tableData,
      theme: 'grid',
      styles: { halign: 'center' },
      headStyles: { fillColor: [76, 175, 80] }
    });
  
    // Resumen
    const totalCompleted = data.reduce((acc, h) => acc + h.days.filter(d => d).length, 0);
    const totalDays = data.reduce((acc, h) => acc + h.days.length, 0);
    const globalPercent = totalDays ? Math.round((totalCompleted / totalDays) * 100) : 0;
  
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.text(`Cumplimiento general del mes: ${globalPercent}%`, 14, finalY);
  
    doc.save('reporte_habitos_mensual.pdf');
  };
  

  exportExcelBtn.onclick = () => {
    let csv = 'Hábito,Completados,Total,Días (%)\n';
  
    data.forEach(habit => {
      const completed = habit.days.filter(d => d).length;
      const total = habit.days.length;
      const percent = Math.round((completed / total) * 100);
  
      csv += `${habit.name},${completed},${total},${percent}%\n`;
    });
  
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
  
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte_habitos.csv';
    a.click();
  
    URL.revokeObjectURL(url);
  };
  
  function generateMonthlyReport() {
    const month = new Date().toLocaleString('es-ES', { month: 'long', year: 'numeric' });
  
    let report = {
      month,
      totalHabits: data.length,
      totalDays: 0,
      completedDays: 0,
      habits: []
    };
  
    data.forEach(habit => {
      const completed = habit.days.filter(d => d).length;
      report.completedDays += completed;
      report.totalDays += habit.days.length;
  
      report.habits.push({
        name: habit.name,
        completed,
        total: habit.days.length,
        percent: Math.round((completed / habit.days.length) * 100)
      });
    });
  
    report.globalPercent = report.totalDays
      ? Math.round((report.completedDays / report.totalDays) * 100)
      : 0;
  
    return report;
  }
  
render();
