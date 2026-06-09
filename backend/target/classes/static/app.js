document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const jobList = document.getElementById('jobs');
    const jobForm = document.getElementById('jobForm');
    const searchInput = document.createElement('input');
    const paginationDiv = document.createElement('div');
    const toastContainer = document.createElement('div');
    const modalOverlay = document.createElement('div');
    const modalContent = document.createElement('div');

    // Setup UI components
    searchInput.type = 'text';
    searchInput.placeholder = 'Search jobs...';
    searchInput.id = 'search';
    searchInput.style.marginBottom = '1rem';
    searchInput.style.padding = '0.5rem 1rem';
    searchInput.style.border = '1px solid var(--clr-muted)';
    searchInput.style.borderRadius = 'var(--radius)';
    searchInput.style.width = '100%';
    searchInput.style.boxSizing = 'border-box';
    // Insert search above job list
    const jobListSection = document.querySelector('.job-list');
    jobListSection.insertBefore(searchInput, jobList);

    // Pagination container
    paginationDiv.id = 'pagination';
    paginationDiv.style.display = 'flex';
    paginationDiv.style.justifyContent = 'center';
    paginationDiv.style.gap = '0.5rem';
    paginationDiv.style.marginTop = '1rem';
    jobListSection.appendChild(paginationDiv);

    // Toast container
    toastContainer.id = 'toastContainer';
    toastContainer.style.position = 'fixed';
    toastContainer.style.bottom = '1rem';
    toastContainer.style.right = '1rem';
    toastContainer.style.zIndex = '1000';
    document.body.appendChild(toastContainer);

    // Modal overlay
    modalOverlay.id = 'modalOverlay';
    modalOverlay.style.position = 'fixed';
    modalOverlay.style.top = '0';
    modalOverlay.style.left = '0';
    modalOverlay.style.width = '100%';
    modalOverlay.style.height = '100%';
    modalOverlay.style.background = 'rgba(0,0,0,0.6)';
    modalOverlay.style.display = 'none';
    modalOverlay.style.alignItems = 'center';
    modalOverlay.style.justifyContent = 'center';
    modalOverlay.style.zIndex = '1000';
    document.body.appendChild(modalOverlay);

    // Modal content (form for edit)
    modalContent.id = 'modalContent';
    modalContent.style.background = 'var(--clr-surface)';
    modalContent.style.padding = '1.5rem';
    modalContent.style.borderRadius = 'var(--radius)';
    modalContent.style.boxShadow = 'var(--shadow)';
    modalContent.style.minWidth = '300px';
    modalOverlay.appendChild(modalContent);

    // State
    let currentPage = 0;
    const pageSize = 5;
    let totalPages = 0;
    let allJobs = [];
    let currentEditId = null;

    // Helper: show toast
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.textContent = message;
        toast.style.background = type === 'error' ? '#ff4d4f' : 'var(--clr-primary)';
        toast.style.color = '#fff';
        toast.style.padding = '0.6rem 1rem';
        toast.style.marginTop = '0.5rem';
        toast.style.borderRadius = 'var(--radius)';
        toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    // Load jobs with pagination
    async function loadJobs(page = 0) {
        try {
            const resp = await fetch(`/api/jobs?page=${page}&size=${pageSize}&sort=postedDate,desc`);
            if (!resp.ok) throw new Error('Failed to fetch jobs');
            const data = await resp.json();
            // Spring returns a Page object; content holds jobs.
            allJobs = data.content || [];
            totalPages = data.totalPages || 0;
            currentPage = page;
            renderJobs(allJobs);
            renderPagination();
        } catch (err) {
            console.error(err);
            showToast('Error loading jobs', 'error');
        }
    }

    function renderJobs(jobs) {
        jobList.innerHTML = '';
        const filter = searchInput.value.trim().toLowerCase();
        const filtered = jobs.filter(j => j.title.toLowerCase().includes(filter) || j.location.toLowerCase().includes(filter) || j.description.toLowerCase().includes(filter));
        filtered.forEach(job => {
            const li = document.createElement('li');
            li.className = 'job-item';
            li.dataset.id = job.id;
            li.innerHTML = `
                <h3>${job.title}</h3>
                <p><strong>Location:</strong> ${job.location}</p>
                <p><strong>Company:</strong> ${job.company || ''}</p>
                <p>${job.description}</p>
                <div style="margin-top:0.5rem;">
                    <button class="editBtn" style="margin-right:0.5rem;">Edit</button>
                    <button class="deleteBtn" style="background:#ff4d4f;">Delete</button>
                </div>
            `;
            jobList.appendChild(li);
        });
    }

    function renderPagination() {
        paginationDiv.innerHTML = '';
        if (totalPages <= 1) return;
        for (let i = 0; i < totalPages; i++) {
            const btn = document.createElement('button');
            btn.textContent = i + 1;
            btn.style.padding = '0.4rem 0.8rem';
            btn.style.border = 'none';
            btn.style.borderRadius = 'var(--radius)';
            btn.style.background = i === currentPage ? 'var(--clr-primary)' : 'var(--clr-surface)';
            btn.style.color = i === currentPage ? '#fff' : 'var(--clr-text)';
            btn.addEventListener('click', () => loadJobs(i));
            paginationDiv.appendChild(btn);
        }
    }

    // Search handler (client‑side)
    searchInput.addEventListener('input', () => renderJobs(allJobs));

    // Form submit – create new job
    jobForm.addEventListener('submit', async e => {
        e.preventDefault();
        const title = document.getElementById('title').value.trim();
        const location = document.getElementById('location').value.trim();
        const description = document.getElementById('description').value.trim();
        const company = document.getElementById('company') ? document.getElementById('company').value.trim() : '';
        const salary = document.getElementById('salary') ? document.getElementById('salary').value.trim() : '';
        if (!title || !location || !description) return;
        const payload = { title, location, description, company, salary };
        try {
            const resp = await fetch('/api/jobs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!resp.ok) throw new Error('Failed to create job');
            showToast('Job added');
            jobForm.reset();
            loadJobs(currentPage);
        } catch (err) {
            console.error(err);
            showToast('Error adding job', 'error');
        }
    });

    // Delegate edit / delete actions
    jobList.addEventListener('click', e => {
        const target = e.target;
        if (target.classList.contains('editBtn')) {
            const li = target.closest('li');
            const id = li.dataset.id;
            const job = allJobs.find(j => j.id == id);
            openEditModal(job);
        } else if (target.classList.contains('deleteBtn')) {
            const li = target.closest('li');
            const id = li.dataset.id;
            if (confirm('Delete this job?')) {
                deleteJob(id);
            }
        }
    });

    async function deleteJob(id) {
        try {
            const resp = await fetch(`/api/jobs/${id}`, { method: 'DELETE' });
            if (!resp.ok) throw new Error('Delete failed');
            showToast('Job deleted');
            loadJobs(currentPage);
        } catch (err) {
            console.error(err);
            showToast('Error deleting job', 'error');
        }
    }

    // Modal for edit
    function openEditModal(job) {
        currentEditId = job.id;
        modalContent.innerHTML = `
            <h2>Edit Job</h2>
            <form id="modalForm">
                <input type="text" id="modalTitle" placeholder="Title" value="${job.title}" required />
                <input type="text" id="modalLocation" placeholder="Location" value="${job.location}" required />
                <input type="text" id="modalCompany" placeholder="Company" value="${job.company || ''}" />
                <input type="number" id="modalSalary" placeholder="Salary" value="${job.salary || ''}" />
                <textarea id="modalDescription" placeholder="Description" rows="4" required>${job.description}</textarea>
                <button type="submit" style="margin-top:0.5rem;">Save</button>
                <button type="button" id="modalCancel" style="margin-left:0.5rem; background:#ff4d4f;">Cancel</button>
            </form>
        `;
        modalOverlay.style.display = 'flex';
        const modalForm = document.getElementById('modalForm');
        modalForm.addEventListener('submit', async ev => {
            ev.preventDefault();
            const updated = {
                title: document.getElementById('modalTitle').value.trim(),
                location: document.getElementById('modalLocation').value.trim(),
                company: document.getElementById('modalCompany').value.trim(),
                salary: document.getElementById('modalSalary').value.trim(),
                description: document.getElementById('modalDescription').value.trim()
            };
            try {
                const resp = await fetch(`/api/jobs/${currentEditId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updated)
                });
                if (!resp.ok) throw new Error('Update failed');
                showToast('Job updated');
                modalOverlay.style.display = 'none';
                loadJobs(currentPage);
            } catch (err) {
                console.error(err);
                showToast('Error updating job', 'error');
            }
        });
        document.getElementById('modalCancel').addEventListener('click', () => {
            modalOverlay.style.display = 'none';
        });
    }

    // Initial load
    loadJobs();
});
