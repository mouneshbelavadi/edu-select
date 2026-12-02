
    function initCollegeSearchSelect2() {
        if (!window.jQuery || !$.fn || !$.fn.select2) return;

        $('.js-select2').each(function() {
            const select = $(this);
            if (select.hasClass('select2-hidden-accessible')) return;
            select.select2({
                width: '100%',
                placeholder: select.data('placeholder') || 'Select',
                allowClear: true,
                closeOnSelect: true
            });
        });
    }

    function syncRadioPills() {
        document.querySelectorAll('.filter-controls .form-check').forEach(item => {
            item.classList.toggle('is-selected', !!item.querySelector('input[type="radio"]:checked'));
        });

        document.querySelectorAll('.management-group input[type="radio"]').forEach(input => {
            const label = document.querySelector(`label[for="${input.id}"]`);
            if (label) label.classList.toggle('is-selected', input.checked);
        });
    }

    function isbToggle(btn) {
        var item = btn.closest('.isb-item');
        var isOpen = item.classList.contains('isb-open');
        item.parentElement.querySelectorAll('.isb-item.isb-open').forEach(function(el) {
            el.classList.remove('isb-open');
        });
        if (!isOpen) item.classList.add('isb-open');
    }

    function openCollegeModal(collegeId, collegeCode, collegeName) {
        document.getElementById('collegeModalTitle').textContent = `${collegeCode}: ${collegeName.toUpperCase()}`;
        document.getElementById('collegeModalBody').innerHTML = `
            <div class="text-center p-4">
                <div class="spinner-border text-primary" role="status"></div>
                <p class="mt-2">Loading college details...</p>
            </div>`;
        document.getElementById('collegeModalOverlay').style.display = 'block';
        document.body.style.overflow = 'hidden';

        fetch(`/information-desk-college-and-course-search/detail/${collegeId}`, {
                headers: {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(res => res.json())
            .then(response => {
                if (!response.success) throw new Error('Failed');
                renderCollegeModal(response.data);
            })
            .catch(() => {
                document.getElementById('collegeModalBody').innerHTML =
                    '<div class="text-center p-4 text-danger">Error loading details. Please try again.</div>';
            });
    }

    function closeCollegeModal() {
        document.getElementById('collegeModalOverlay').style.display = 'none';
        document.body.style.overflow = '';
    }

    document.getElementById('collegeModalOverlay').addEventListener('click', function(e) {
        if (e.target === this) closeCollegeModal();
    });

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function isUsefulContactValue(value) {
        if (value == null) return false;
        const normalized = String(value).trim();
        if (normalized === '') return false;
        return !/^(n\/?a|na|null|undefined|none|-|--)$/i.test(normalized);
    }

    function cleanLabeledContactLine(raw) {
        if (!raw) return '';

        let line = String(raw).replace(/\r\n|\r|\n/g, ' ');

        line = line.replace(/\s+/g, ' ').trim();

        const removablePatterns = [
            /Phones\s*\(off\)\s*:\s*(N\/?A|NA|null|undefined|-|--)/gi,
            /Phones\s*\(Resi\)\s*:\s*(N\/?A|NA|null|undefined|-|--)/gi,
            /Mobile\s*No\s*:\s*(N\/?A|NA|null|undefined|-|--)/gi,
            /Fax\s*:\s*(N\/?A|NA|null|undefined|-|--)/gi,
            /Email\s*:\s*(N\/?A|NA|null|undefined|-|--)?/gi,
            /Website\s*:\s*(N\/?A|NA|null|undefined|-|--)/gi,
        ];

        removablePatterns.forEach((pattern) => {
            line = line.replace(pattern, ' ');
        });

        line = line.replace(/\s{2,}/g, ' ').trim();

        return line;
    }

    function formatContactObject(contact) {
        const rows = [];

        const name = contact.contact_person_name || contact.contact_person || contact.person_name || contact.name;
       // const contactType = contact.contact_type;
        const designation = contact.designation;
        const office = contact.office_number || contact.office_phone;
        const mobile = contact.mobile || contact.mobile_no;
        const residence = contact.residence_number || contact.residence_phone;
        const fax = contact.fax;
        const email = contact.email;
        const website = contact.website;

        if (isUsefulContactValue(name)) rows.push(`<div>${escapeHtml(name)}</div>`);
        // if (isUsefulContactValue(contactType)) rows.push(`<div>${escapeHtml(contactType)}</div>`);
        if (isUsefulContactValue(designation)) rows.push(`<div>${escapeHtml(designation)}</div>`);
        if (isUsefulContactValue(office)) rows.push(`<div><strong>Phone (Off):</strong> ${escapeHtml(office)}</div>`);
        if (isUsefulContactValue(mobile)) rows.push(`<div><strong>Mobile:</strong> ${escapeHtml(mobile)}</div>`);
        if (isUsefulContactValue(residence)) rows.push(`<div><strong>Phone (Resi):</strong> ${escapeHtml(residence)}</div>`);
        if (isUsefulContactValue(fax)) rows.push(`<div><strong>Fax:</strong> ${escapeHtml(fax)}</div>`);
        if (isUsefulContactValue(email)) rows.push(`<div><strong>Email:</strong> ${escapeHtml(email)}</div>`);
        if (isUsefulContactValue(website)) rows.push(`<div><strong>Website:</strong> <a href="${escapeHtml(website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(website)}</a></div>`);

        if (rows.length > 0) {
            return rows.join('');
        }

        const fallback = Object.entries(contact)
            .filter(([, value]) => isUsefulContactValue(value))
            .map(([, value]) => cleanLabeledContactLine(value))
            .filter(Boolean)
            .map((value) => `<div>${escapeHtml(value)}</div>`);

        return fallback.join('');
    }

    function formatContacts(data) {
        const source = data.contacts ?? data.contact_information ?? data.contact_details ?? data.contact_info ?? null;

        if (!source) return 'N/A';

        if (typeof source === 'string') {
            const cleaned = cleanLabeledContactLine(source);
            return cleaned ? escapeHtml(cleaned) : 'N/A';
        }

        if (Array.isArray(source)) {
            const blocks = source
                .map((item) => {
                    if (typeof item === 'string') {
                        const cleaned = cleanLabeledContactLine(item);
                        return cleaned ? `<div>${escapeHtml(cleaned)}</div>` : '';
                    }

                    if (item && typeof item === 'object') {
                        return formatContactObject(item);
                    }

                    return '';
                })
                .filter(Boolean);

            return blocks.length ? blocks.join('<hr style="margin:8px 0;">') : 'N/A';
        }

        if (typeof source === 'object') {
            const formatted = formatContactObject(source);
            return formatted || 'N/A';
        }

        return 'N/A';
    }

    function renderCollegeModal(data) {
        const contactInformationHtml = formatContacts(data);

        document.getElementById('collegeModalTitle').innerHTML =
            `${data.college_code || ''}: ${data.college_name || ''}`;

        document.getElementById('collegeModalBody').innerHTML = `
        <table border="0" class="table table-college collegeModal mb-0">
            <tbody>
                <tr>
                    <td colspan="2"><strong>Previous College Name</strong></td>
                    <td colspan="6">N/A</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>College Name</strong></td>
                    <td colspan="6">
                        ${data.college_name || 'N/A'}
                        ${data.website ? `&nbsp;&nbsp;<a href="${data.website}" target="_blank">[Click here to open website]</a>` : ''}
                    </td>
                </tr>
                <tr>
                    <td colspan="2"><strong>Management</strong></td>
                    <td colspan="2">${data.management_type || 'N/A'}</td>
                    <td colspan="2"><strong>Year of Inception of College</strong></td>
                    <td colspan="2">${data.inception_year || 'N/A'}</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>Date of Permission for MBBS</strong></td>
                    <td colspan="2">${data.inception_date || data.inception_date || 'N/A'}</td>
                    <td colspan="2"><strong>College Code</strong></td>
                    <td colspan="2">${data.college_code || 'N/A'}</td>
                </tr>
                <tr>
                    <td><strong>Mobile</strong></td>
                    <td colspan="2">${data.mobile || 'N/A'}</td>
                    <td><strong>Landline</strong></td>
                    <td colspan="2">${data.landline || 'N/A'}</td>
                    <td><strong>Fax</strong></td>
                    <td>${data.fax || 'N/A'}</td>
                </tr>
                <tr>
                    <td><strong>Email</strong></td>
                    <td colspan="3">${data.email || 'N/A'}</td>
                    <td colspan="2"><strong>State</strong></td>
                    <td colspan="2">${data.state_name || 'N/A'}</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>Address</strong></td>
                    <td colspan="6">${data.address || ''}, ${data.city || ''} - ${data.pincode || ''}</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>Contact Information</strong></td>
                    <td colspan="6">${contactInformationHtml}</td>
                </tr>
            </tbody>
        </table>`;
    }

    function getFilterValues() {
        const sel = id => Array.from(document.getElementById(id).selectedOptions).map(o => o.value).filter(Boolean);
        return {
            course_name: document.getElementById('courseFilter').value,
            state: sel('stateFilter'),
            university: sel('universityFilter'), // ✅ ye hai
            college_name: sel('collegeFilter'),
            management: document.querySelector('input[name="management"]:checked').value,
            year: document.getElementById('yearFilter').value,
            // ❌ university_name property yahan return hi nahi hoti!
        };
    }

    function buildFilterQueryParams() {
        const f = getFilterValues();
        const params = new URLSearchParams();

        if (f.course_name) params.append('course_name', f.course_name);
        if (f.management) params.append('management_type', f.management);
        if (f.year) params.append('academic_year', f.year);

        f.state.forEach(s => params.append('state[]', s));
        f.university.forEach(u => params.append('university_id[]', u));
        f.college_name.forEach(c => params.append('college_name[]', c));

        return params;
    }

    let currentPerPage = 25;
    let currentPage = 1;
    let cachedUniversities = [];
    let cachedColleges = [];

    // Results for a selected year carry no seats / NMC recognition / LOP, so those columns are shown blank.
    let resultsHideSeatColumns = false;

    function applyFilters(page = 1) {
        const f = getFilterValues();
        resultsHideSeatColumns = !!f.year;
        const params = new URLSearchParams();

        if (f.course_name) params.append('course_name', f.course_name);
        if (f.management) params.append('management_type', f.management);
        if (f.year) params.append('academic_year', f.year);
        params.append('page', String(page));
        params.append('per_page', String(currentPerPage));

        f.state.forEach(s => params.append('state[]', s));
        f.university.forEach(u => params.append('university_id[]', u));
        f.college_name.forEach(c => params.append('college_name[]', c));

        document.getElementById('resultsContainer').innerHTML =
            '<div class="no-results">Loading...</div>';

        fetch(`/information-desk-college-and-course-search/search?${params}`)
            .then(res => {
                if (!res.ok) {
                    throw new Error(`Server error: ${res.status}`);
                }
                return res.json();
            })
            .then((response) => {
                const {
                    data,
                    success,
                    message,
                    error_detail,
                    total_college_count,
                    total_seats,
                    total_records
                } = response;

                console.log('Search response:', response);

                if (!success) {
                    let errorHtml = message || 'Search failed';
                    if (error_detail) {
                        errorHtml += `<br><small style="color:#666;font-size:12px;">${error_detail}</small>`;
                    }
                    document.getElementById('resultsContainer').innerHTML =
                        `<div class="no-results">${errorHtml}</div>`;
                    document.getElementById('totalCount').textContent = '0';
                    return;
                }

                const pagination = response.pagination || {
                    total: total_records ?? response.total ?? (data || []).length,
                    current_page: response.current_page || page,
                    last_page: response.last_page || 1,
                    per_page: response.per_page || currentPerPage,
                };

                currentPage = parseInt(pagination.current_page) || 1;
                currentPerPage = parseInt(pagination.per_page) || currentPerPage;

                displayResults(data || [], pagination, {
                    total_college_count,
                    total_seats,
                    total_records
                });
            })
            .catch(err => {
                console.error('Search error:', err);
                document.getElementById('resultsContainer').innerHTML =
                    `<div class="no-results">Network error. Please check your connection and try again.<br><small style="color:#666;">${err.message}</small></div>`;
                document.getElementById('totalCount').textContent = '0';
            });
    }

    function renderRecognitionStatus(item) {
        let seatRows = item.seat_matrix;

        if (typeof seatRows === 'string') {
            try {
                seatRows = JSON.parse(seatRows);
            } catch (error) {
                seatRows = [];
            }
        }

        if (!Array.isArray(seatRows)) {
            seatRows = seatRows && typeof seatRows === 'object' ? [seatRows] : [];
        }

        const valueFrom = (row, keys) => {
            for (const key of keys) {
                if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
                    return escapeHtml(row[key]);
                }
            }
            return '-';
        };

        const table = seatRows.length ? `
            <table class="seat-matrix">
                <thead><tr>
                    <th>Recognition / Permission Granted</th>
                    <th>Academic Year</th>
                    <th>Grand Total of seats</th>
                </tr></thead>
                <tbody>${seatRows.map(row => `<tr>
                    <td>${valueFrom(row, ['recognition_label', 'recognition_permission_granted', 'recognition_permission', 'permission_granted', 'status'])}</td>
                    <td>${valueFrom(row, ['academic_year', 'year'])}</td>
                    <td>${valueFrom(row, ['grand_total_of_seats', 'grand_total_seats', 'total_seats', 'seats'])}</td>
                </tr>`).join('')}</tbody>
            </table>` : '';

        const recognitionStatus = String(item.recognition_status ?? '').trim();
        const remarks = [
            item.remark,
            item.remarks,
            item.additional_remarks,
            ...seatRows.map(row => row.special_comments),
        ]
            .flatMap(value => Array.isArray(value) ? value : [value])
            .map(value => String(value ?? '').trim())
            .filter(value => value && value !== recognitionStatus);
        const uniqueRemarks = [...new Set(remarks)];
        const remarksHtml = uniqueRemarks.length ? `
            <div class="seat-matrix-remarks">
                <strong>Any special comments regarding withdrawal of recognition / permission / Reduction of seats:</strong>
                <ul class="recog-popup-list">${uniqueRemarks.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
            </div>` : '';

        const statusPoints = recognitionStatus
            .split(/(?<=\.)\s+(?=[A-Z])/)
            .map(point => point.trim())
            .filter(Boolean);
        const recognitionStatusHtml = statusPoints.length ? `
            <div class="seat-matrix-remarks">
                <ul class="recog-popup-list">${statusPoints.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
            </div>` : '';

        const remarkListHtml = uniqueRemarks.length
            ? `<ul class="recog-popup-list">${uniqueRemarks.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
            : '';
        const statusTextHtml = recognitionStatus
            ? `<div>${escapeHtml(recognitionStatus)}</div>`
            : '';
        const notesHtml = statusTextHtml + remarkListHtml;

        return { table, notesHtml };
    }

    let recognitionPopupRows = [];

    function openRecogModal(index) {
        const row = recognitionPopupRows[index];
        if (!row) return;
        document.getElementById('recogModalTitle').textContent = `${row.course} – Recognition / Permission History`;
        document.getElementById('recogModalBody').innerHTML = row.html;
        document.getElementById('recogModalOverlay').style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    function closeRecogModal() {
        document.getElementById('recogModalOverlay').style.display = 'none';
        document.body.style.overflow = '';
    }

    document.getElementById('recogModalOverlay').addEventListener('click', function(e) {
        if (e.target === this) closeRecogModal();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeRecogModal();
    });

    function renderPage(page) {
        applyFilters(page);
    }

    function displayResults(data, pagination, stats = {}) {
        const container = document.getElementById('resultsContainer');
        const total = parseInt(pagination?.total) ?? data.length;
        const current = parseInt(pagination?.current_page) || 1;
        const perPage = parseInt(pagination?.per_page) || currentPerPage;
        const offset = (current - 1) * perPage;

        document.getElementById('totalCount').textContent = total;

        if (total === 0) {
            container.innerHTML = '<div class="no-results">No records found matching your search criteria.</div>';
            return;
        }

        // API se aaye poore result-set ke totals ko priority do.
        // Sirf current page ke data se calculate karna fallback hai
        // (jab backend ye fields na bheje).
        const uniqueColleges = stats.total_college_count ?? new Set(data.map(i => i.college_id)).size;
        const totalSeats = stats.total_seats ?? data.reduce((s, i) => s + (parseInt(i.approved_seat) || 0), 0);
        const totalRecords = stats.total_records ?? total;

        recognitionPopupRows = [];

        let html = `
        <div style="font-size:13px;color:#333;margin-bottom:8px;">
            <strong>Total College Count : ${uniqueColleges}</strong>
            &nbsp;|&nbsp;
            <strong>Total Results : ${totalRecords}</strong>
            ${resultsHideSeatColumns ? '' : `&nbsp;|&nbsp;<strong>Total Seats : ${totalSeats}</strong>`}
        </div>

        ${renderTopBar(pagination)}

        <div style="overflow-x:auto;">
        <table class="table table-bordered results-table">
            <thead><tr>
                <th style="width:4%">Sl.No.</th>
                <th>Course Name</th>
                <th>State</th>
                <th>Name and Address of Medical College / Medical Institution</th>
                <th>University Name</th>
                <th>Management of College</th>
                <th>Year of Inception of College</th>
                <th>Annual Intake (Seats)</th>
                <th>Status of NMC Recognition</th>
                <th>Date of Last LOP</th>
            </tr></thead>
            <tbody>`;

        data.forEach((item, index) => {
            const courseName = item.course_name || item.course?.course_name || '-';
            const stateName = item.state_name || item.state?.name || '-';
            const collegeName = item.college_name || item.college?.college_name || '-';
            const collegeCode = (item.college_code || item.college?.college_code || '').trim();
            const address = item.address || item.college?.address || '';
            const universityName = item.university_name || item.university?.name || '-';
            const mgmt = item.management_type || item.college?.management_type?.name || '-';
            const mgmtShort = mgmt === 'Government' ? 'Government' : mgmt === 'Private' ? 'Private' : mgmt;
            const inceptionYear = item.inception_year || item.college?.inception_year || '-';
            const seats = item.approved_seat ?? '-';
            const recog = renderRecognitionStatus(item);
            let nmcStatus = '-';
            if (recog.table) {
                nmcStatus = `<button type="button" class="recog-btn" title="View recognition / permission history" aria-label="View recognition / permission history" onclick="openRecogModal(${recognitionPopupRows.length})">&#9776;</button>`;
                recognitionPopupRows.push({ course: courseName, html: recog.table });
            }
            if (recog.notesHtml) {
                nmcStatus = `<div style="text-align:left">${recog.table ? nmcStatus : ''}${recog.notesHtml}</div>`;
            }
            const dateOfLop = item.lop_date ?
                new Date(item.lop_date).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                }) :
                '-';

            const safeCode = collegeCode.replace(/'/g, "\\'");
            const safeName = collegeName.replace(/'/g, "\\'");

            const collegeDisplay = `
            <a href="javascript:void(0)"
               onclick="openCollegeModal(${item.college_id}, '${safeCode}', '${safeName}')"
               style="color:#1a73e8;text-decoration:none;font-weight:500;cursor:pointer;">
                ${collegeCode ? collegeCode + ':<br>' : ''}${collegeName}
            </a>
            ${address ? `<br><small class="text-muted">${address}</small>` : ''}`;

            html += `<tr>
                <td style="text-align:center">${offset + index + 1}</td>
                <td>${courseName}</td>
                <td>${stateName}</td>
                <td>${collegeDisplay}</td>
                <td>${universityName}</td>
                <td>${mgmtShort}</td>
                <td style="text-align:center">${inceptionYear}</td>
                <td style="text-align:center">${resultsHideSeatColumns ? '' : seats}</td>
                <td class="seat-matrix-cell">${resultsHideSeatColumns ? '' : nmcStatus}</td>
                <td style="text-align:center">${resultsHideSeatColumns ? '' : dateOfLop}</td>
            </tr>`;
        });

        html += `</tbody></table></div>`;
        html += renderPaginationLinks(pagination);
        container.innerHTML = html;
        initCollegeSearchSelect2();

        container.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }

    function renderTopBar(pagination) {
        if (!pagination) return '';
        const perPage = parseInt(pagination.per_page) || currentPerPage;
        const current = parseInt(pagination.current_page) || 1;
        const last = parseInt(pagination.last_page) || 1;
        const total = parseInt(pagination.total) || 0;
        const from = total > 0 ? (current - 1) * perPage + 1 : 0;
        const to = Math.min(current * perPage, total);

        return `
        <div style="display:flex;justify-content:space-between;align-items:center;
                    margin-bottom:10px;flex-wrap:wrap;gap:8px;padding:8px 0;
                    border-top:1px solid #dee2e6;border-bottom:1px solid #dee2e6;">
            <div style="display:flex;align-items:center;gap:6px;font-size:13px;">
                <span>Show</span>
                <select class="form-select form-select-sm js-select2" style="width:80px;"
                    onchange="currentPerPage=parseInt(this.value);renderPage(1);">
                    <option value="25"  ${perPage==25  ?'selected':''}>25</option>
                    <option value="50"  ${perPage==50  ?'selected':''}>50</option>
                    <option value="100" ${perPage==100 ?'selected':''}>100</option>
                    <option value="500" ${perPage==500 ?'selected':''}>500</option>
                </select>
                <span>entries per page</span>
            </div>
            <div style="font-size:13px;color:#555;">
                Showing <strong>${from}</strong> – <strong>${to}</strong> of
                <strong>${total}</strong> records &nbsp;|&nbsp;
                Page <strong>${current}</strong> of <strong>${last}</strong>
            </div>
        </div>`;
    }

    function renderPaginationLinks(pagination) {
        if (!pagination || parseInt(pagination.last_page) <= 1) return '';

        const current = parseInt(pagination.current_page);
        const last = parseInt(pagination.last_page);

        const btnBase = 'display:inline-block;padding:5px 11px;border:1px solid #dee2e6;border-radius:4px;font-size:13px;text-decoration:none;cursor:pointer;';
        const btnActive = btnBase + 'background:#0088cc;border-color:#0088cc;color:#fff;font-weight:bold;';
        const btnEnabled = btnBase + 'background:#fff;color:#0088cc;';
        const btnDisabled = btnBase + 'background:#f8f9fa;color:#aaa;cursor:default;';
        const btnText = btnBase + 'border:none;color:#555;cursor:default;padding:5px 6px;';

        let html = `<div style="display:flex;justify-content:center;margin-top:16px;margin-bottom:8px;">
            <div style="display:flex;flex-direction:row;flex-wrap:wrap;gap:4px;align-items:center;">`;

        // Previous
        html += current > 1 ?
            `<a onclick="renderPage(${current-1})" href="javascript:void(0)" style="${btnEnabled}">Previous</a>` :
            `<span style="${btnDisabled}">Previous</span>`;

        // Window logic
        const win = 2;
        const start = Math.max(1, current - win);
        const end = Math.min(last, current + win);

        if (start > 1) {
            html += `<a onclick="renderPage(1)" href="javascript:void(0)" style="${btnEnabled}">1</a>`;
            if (start > 2) html += `<span style="${btnText}">…</span>`;
        }

        for (let i = start; i <= end; i++) {
            html += i === current ?
                `<span style="${btnActive}">${i}</span>` :
                `<a onclick="renderPage(${i})" href="javascript:void(0)" style="${btnEnabled}">${i}</a>`;
        }

        if (end < last) {
            if (end < last - 1) html += `<span style="${btnText}">…</span>`;
            html += `<a onclick="renderPage(${last})" href="javascript:void(0)" style="${btnEnabled}">${last}</a>`;
        }

        // Next
        html += current < last ?
            `<a onclick="renderPage(${current+1})" href="javascript:void(0)" style="${btnEnabled}">Next</a>` :
            `<span style="${btnDisabled}">Next</span>`;

        html += `</div></div>`;
        return html;
    }

    document.addEventListener('DOMContentLoaded', () => {
        initCollegeSearchSelect2();
        syncRadioPills();

        // Cache initial universities and colleges
        $('#universityFilter option:not(:first)').each(function() {
            cachedUniversities.push({
                id: $(this).val(),
                name: $(this).text()
            });
        });
        
        $('#collegeFilter option:not(:first)').each(function() {
            cachedColleges.push({
                id: $(this).val(),
                college_name: $(this).text()
            });
        });

        document.querySelectorAll('input[name="management"]').forEach(input => {
            input.addEventListener('change', syncRadioPills);
        });

        const emptySelects = () => $('#universityFilter, #collegeFilter').html('<option value="">ALL</option>');

        $('#stateFilter').on('change', function() {
            const stateIds = $(this).val();
            
            // If no state selected, restore cached data
            if (!stateIds || stateIds.length === 0) {
                $('#universityFilter').html('<option value="">ALL</option>');
                cachedUniversities.forEach(u => {
                    $('#universityFilter').append(`<option value="${u.id}">${u.name}</option>`);
                });
                $('#universityFilter').val(null).trigger('change.select2');

                $('#collegeFilter').html('<option value="">ALL</option>');
                cachedColleges.forEach(c => {
                    $('#collegeFilter').append(`<option value="${c.id}">${c.college_name}</option>`);
                });
                $('#collegeFilter').val(null).trigger('change.select2');
                return;
            }

            // If state is selected, fetch filtered data
            const params = { state_id: stateIds };
            
            $.get('/get-universities', params, res => {
                $('#universityFilter').html('<option value="">ALL</option>');
                if (res && res.length > 0) {
                    res.forEach(u => $('#universityFilter').append(`<option value="${u.id}">${u.name}</option>`));
                }
                $('#universityFilter').val(null).trigger('change.select2');
            });

            $.get('/get-colleges', params, res => {
                $('#collegeFilter').html('<option value="">ALL</option>');
                if (res && res.length > 0) {
                    res.forEach(c => $('#collegeFilter').append(`<option value="${c.id}">${c.college_name}</option>`));
                }
                $('#collegeFilter').val(null).trigger('change.select2');
            });
        });
        $('#universityFilter').on('change', function() {
            $.get('/get-colleges', {
                state_id: $('#stateFilter').val(),
                university_id: $(this).val()
            }, res => {
                $('#collegeFilter').html('<option value="">ALL</option>');
                res.forEach(c => $('#collegeFilter').append(`<option value="${c.id}">${c.college_name}</option>`));
                $('#collegeFilter').val(null).trigger('change.select2');
            });
        });
    });

    document.getElementById('searchBtn').addEventListener('click', e => {
        e.preventDefault();
        applyFilters();
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
        document.getElementById('searchForm').reset();
        syncRadioPills();

        currentPage = 1;
        currentPerPage = 25;

        // Clear results first so the dynamic "entries per page" select
        // (which also has the js-select2 class) is removed from the DOM
        // before we trigger change events below.
        document.getElementById('resultsContainer').innerHTML =
            '<div class="no-results">No data available. Click "Search" to see results.</div>';
        document.getElementById('totalCount').textContent = '0';

        // Restore cached universities and colleges
        $('#universityFilter').html('<option value="">ALL</option>');
        cachedUniversities.forEach(u => {
            $('#universityFilter').append(`<option value="${u.id}">${u.name}</option>`);
        });

        $('#collegeFilter').html('<option value="">ALL</option>');
        cachedColleges.forEach(c => {
            $('#collegeFilter').append(`<option value="${c.id}">${c.college_name}</option>`);
        });

        // Only trigger the fixed filter selects — the dynamic per-page
        // select must not be included here.
        $('#courseFilter, #yearFilter, #stateFilter, #universityFilter, #collegeFilter').val(null).trigger('change');
    });

    // ═══════════════════ EXPORT TO EXCEL (client-side, chunked) ═══════════════════
    // Server ab poori file nahi banata — sirf ek-ek chunk (page) ka raw data
    // deta hai (/export-chunk). Browser hi baar-baar chunk fetch karke poora
    // dataset jamा karta hai aur SheetJS se XLSX khud build karta hai. Isse
    // koi bhi single server request lambi nahi chalti, aur queue/job ki
    // zaroorat nahi padti.
    const EXPORT_HEADERS = [
        'Sl.No.', 'Course Name', 'State',
        'Name and Address of Medical College / Medical Institution',
        'University Name', 'Management of College',
        'Year of Inception of College', 'Annual Intake (Seats)',
        'Status of NMC Recognition', 'Date of Last LOP',
    ];
    const EXPORT_CHUNK_SIZE = 5000;
    const EXPORT_CONCURRENCY = 2;
    const EXPORT_RETRY_DELAYS = [1200, 2500, 5000, 8000];

    function formatExportDate(value) {
        if (!value) return '-';
        const isoMatch = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) {
            return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
        }
        const parsed = new Date(value);
        if (!isNaN(parsed.getTime())) {
            const dd = String(parsed.getDate()).padStart(2, '0');
            const mm = String(parsed.getMonth() + 1).padStart(2, '0');
            return `${dd}/${mm}/${parsed.getFullYear()}`;
        }
        return String(value);
    }

    function mapExportRow(item, rowNumber) {
        const courseName = item.course_name ?? item.course?.course_name ?? '-';
        const stateName = item.state_name ?? item.state?.name ?? '-';
        const collegeName = item.college_name ?? item.college?.college_name ?? '-';
        const collegeCode = String(item.college_code ?? item.college?.college_code ?? '').trim();
        const address = item.address ?? item.college?.address ?? '';
        const universityName = item.university_name ?? item.university?.name ?? '-';
        const management = item.management_type ?? item.college?.management_type?.name ?? '-';
        const inceptionYear = item.inception_year ?? item.college?.inception_year ?? '-';
        const seats = item.approved_seat ?? '-';
        const nmcStatus = item.remark ?? '-';
        const collegeDetails = [collegeCode ? collegeCode + ':' : null, collegeName, address]
            .filter(Boolean)
            .join('\n');

        return [
            rowNumber, courseName, stateName, collegeDetails, universityName,
            management, inceptionYear, seats, nmcStatus, formatExportDate(item.lop_date),
        ];
    }

    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async function fetchExportChunk(params, page) {
        const chunkParams = new URLSearchParams(params);
        chunkParams.set('page', String(page));
        chunkParams.set('per_page', String(EXPORT_CHUNK_SIZE));

        let lastMessage = 'Export failed. Please try again.';

        for (let attempt = 0; attempt <= EXPORT_RETRY_DELAYS.length; attempt++) {
            const response = await fetch(`/information-desk-college-and-course-search/export-chunk?${chunkParams}`, {
                headers: {
                    'Accept': 'application/json',
                },
            });
            const responseText = await response.text();
            let json = null;
            try {
                json = responseText ? JSON.parse(responseText) : null;
            } catch (error) {
                json = null;
            }

            if (response.ok && json && json.success !== false) {
                return json;
            }

            lastMessage = (json && json.message) || lastMessage;
            if (response.status !== 429 || attempt === EXPORT_RETRY_DELAYS.length) {
                throw new Error(lastMessage);
            }

            await wait(EXPORT_RETRY_DELAYS[attempt]);
        }

        throw new Error(lastMessage);
    }

    async function collectAllExportRows(params, onProgress) {
        const first = await fetchExportChunk(params, 1);
        const rows = [];
        (first.data || []).forEach(item => rows.push(mapExportRow(item, rows.length + 1)));

        const lastPage = Math.max(1, Number(first.last_page) || 1);
        onProgress(rows.length, first.total || rows.length);

        let nextPage = 2;
        while (nextPage <= lastPage) {
            const batchPages = [];
            for (let i = 0; i < EXPORT_CONCURRENCY && nextPage <= lastPage; i++, nextPage++) {
                batchPages.push(nextPage);
            }

            const batchResults = await Promise.all(batchPages.map(page => fetchExportChunk(params, page)));
            batchResults.forEach(result => {
                (result.data || []).forEach(item => rows.push(mapExportRow(item, rows.length + 1)));
            });

            onProgress(rows.length, first.total || rows.length);

        }

        return rows;
    }

    document.getElementById('exportExcelBtn').addEventListener('click', function() {
        const btn = this;
        const btnText = document.getElementById('exportExcelBtnText');
        const originalText = btnText.textContent;
        const totalRecords = Number(document.getElementById('totalCount').textContent.replace(/[^0-9]/g, '')) || 0;

        if (totalRecords <= 0) {
            alert('No records available to export.');
            return;
        }

        if (btn.disabled) {
            return;
        }

        const params = buildFilterQueryParams();

        btn.disabled = true;
        btnText.textContent = 'Preparing Excel...';

        fetch(`/information-desk-college-and-course-search/export?${params}`, {
            headers: {
                'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json',
            },
        })
            .then(async response => {
                if (!response.ok) {
                    const responseText = await response.text();
                    let errorJson = null;
                    try {
                        errorJson = responseText ? JSON.parse(responseText) : null;
                    } catch (error) {
                        errorJson = null;
                    }

                    throw new Error((errorJson && errorJson.message) || 'Export failed. Please try again.');
                }

                const blob = await response.blob();
                const disposition = response.headers.get('Content-Disposition') || '';
                const filenameMatch = disposition.match(/filename="?([^"]+)"?/i);
                const filename = filenameMatch ? filenameMatch[1] : `college-course-search-${new Date().toISOString().slice(0, 10)}.xlsx`;
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                link.remove();
                URL.revokeObjectURL(url);
            })
            .catch(error => {
                alert(error.message || 'Export failed. Please try again.');
            })
            .finally(() => {
                btn.disabled = false;
                btnText.textContent = originalText;
            });
    });
