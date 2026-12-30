const API_BASE_URL = ''; // Empty for proxy

export const api = {
    // Auth
    verifyMember: async (idNumber, password) => {
        const response = await fetch(`/api/verify_member.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_number: idNumber, password }),
        });
        return response.json();
    },

    // Members
    getMember: async (id) => {
        const response = await fetch(`/api/get_member.php?id=${id}`);
        return response.json();
    },

    getMembers: async () => {
        const response = await fetch(`/api/get_members.php`);
        return response.json();
    },

    getMembersByCommand: async (command) => {
        const response = await fetch(`/api/get_members_by_command.php?command=${encodeURIComponent(command)}`);
        return response.json();
    },

    // Products
    getProducts: async () => {
        const response = await fetch(`/api/get_products.php`);
        return response.json();
    },

    // Orders
    saveOrder: async (orderData) => {
        const response = await fetch(`/api/save_order.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData),
        });
        return response.json();
    },

    getOrders: async (phoneNumber) => {
        const response = await fetch(`/api/get_orders.php?phone=${phoneNumber}`);
        return response.json();
    },

    getAllOrders: async (startDate = null, endDate = null) => {
        let url = `/api/get_all_orders.php`;
        const params = [];
        if (startDate) params.push(`start_date=${startDate}`);
        if (endDate) params.push(`end_date=${endDate}`);
        if (params.length) url += `?${params.join('&')}`;
        const response = await fetch(url);
        return response.json();
    },

    getOrderDetails: async (orderNumber) => {
        const response = await fetch(`/api/get_order_details.php?order_number=${orderNumber}`);
        return response.json();
    },

    updateOrderStatus: async (orderId, status, deliveredBy = null) => {
        const response = await fetch(`/api/update_order_status.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_id: orderId, status, delivered_by: deliveredBy }),
        });
        return response.json();
    },

    // Attendance
    getAttendanceHistory: async (memberId) => {
        const response = await fetch(`/api/get_attendance_history.php?member_id=${memberId}`);
        return response.json();
    },

    getAttendanceReport: async (filters = {}) => {
        const params = new URLSearchParams();
        if (filters.startDate) params.append('start_date', filters.startDate);
        if (filters.endDate) params.append('end_date', filters.endDate);
        if (filters.command) params.append('command', filters.command);
        const response = await fetch(`/api/get_attendance_report.php?${params}`);
        return response.json();
    },

    recordAttendance: async (memberId, serviceId, takenBy) => {
        const response = await fetch(`/api/record_attendance.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                member_id: memberId,
                service_id: serviceId,
                attendance_method: 'manual_entry',
                taken_by: takenBy,
            }),
        });
        return response.json();
    },

    getActiveServices: async () => {
        const response = await fetch(`/api/get_active_services.php`);
        return response.json();
    },

    getServices: async () => {
        const response = await fetch(`/api/get_services.php`);
        return response.json();
    },

    // Announcements
    getAnnouncements: async () => {
        const response = await fetch(`/api/get_announcements.php`);
        return response.json();
    },

    // Commands
    getAllCommands: async () => {
        const response = await fetch(`/api/get_all_commands.php`);
        return response.json();
    },

    // Sales Report
    getSalesReport: async (startDate = null, endDate = null) => {
        let url = `/api/get_sales_report.php`;
        const params = [];
        if (startDate) params.push(`start_date=${startDate}`);
        if (endDate) params.push(`end_date=${endDate}`);
        if (params.length) url += `?${params.join('&')}`;
        const response = await fetch(url);
        return response.json();
    },

    // Recruitment & Training
    checkLoginMethod: async (idNumber) => {
        const response = await fetch(`/api/check_login_method.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_number: idNumber }),
        });
        return response.json();
    },

    getRecruits: async (memberId, filters = {}) => {
        const params = new URLSearchParams({ member_id: memberId, ...filters });
        const response = await fetch(`/api/rt_get_recruits.php?${params}`);
        return response.json();
    },

    getRecruit: async (memberId, recruitId) => {
        const response = await fetch(`/api/rt_get_recruit.php?member_id=${memberId}&id=${recruitId}`);
        return response.json();
    },

    createRecruit: async (memberId, recruitData) => {
        const response = await fetch(`/api/rt_create_recruit.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, ...recruitData }),
        });
        return response.json();
    },

    updateRecruit: async (memberId, recruitId, changes) => {
        const response = await fetch(`/api/rt_update_recruit.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, recruit_id: recruitId, ...changes }),
        });
        return response.json();
    },

    updateRecruitStatus: async (memberId, recruitId, status, extra = {}) => {
        const response = await fetch(`/api/rt_update_status.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, recruit_id: recruitId, status, ...extra }),
        });
        return response.json();
    },

    deleteRecruit: async (memberId, recruitId) => {
        const response = await fetch(`/api/rt_delete_recruit.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, recruit_id: recruitId }),
        });
        return response.json();
    },

    getBatches: async (memberId) => {
        const response = await fetch(`/api/rt_batches.php?member_id=${memberId}`);
        return response.json();
    },

    createBatch: async (memberId, batchData) => {
        const response = await fetch(`/api/rt_batches.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, ...batchData }),
        });
        return response.json();
    },

    markAttendance: async (memberId, batchId, attendanceDate, entries) => {
        const response = await fetch(`/api/rt_mark_attendance.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, batch_id: batchId, attendance_date: attendanceDate, entries }),
        });
        return response.json();
    },

    getNonProgression: async (memberId, stage = null) => {
        const params = new URLSearchParams({ member_id: memberId, ...(stage ? { stage } : {}) });
        const response = await fetch(`/api/rt_get_non_progression.php?${params}`);
        return response.json();
    },

    getReports: async (memberId) => {
        const response = await fetch(`/api/rt_reports.php?member_id=${memberId}`);
        return response.json();
    },

    generateReport: async (memberId, reportData) => {
        const response = await fetch(`/api/rt_reports.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, ...reportData }),
        });
        return response.json();
    },

    getAuditLog: async (memberId, filters = {}) => {
        const params = new URLSearchParams({ member_id: memberId, ...filters });
        const response = await fetch(`/api/rt_audit_log.php?${params}`);
        return response.json();
    },

    getCommandsWithIds: async () => {
        const response = await fetch(`/api/rt_get_commands.php`);
        return response.json();
    },

    // ===== Phone Theft Report & Recovery =====

    // Public (no auth) - zones for the QR-prefilled report page
    getZones: async (code = null) => {
        const url = code ? `/api/get_zones.php?code=${encodeURIComponent(code)}` : `/api/get_zones.php`;
        const response = await fetch(url);
        return response.json();
    },

    // Public (no auth) - submit a theft report
    submitTheftReport: async (reportData) => {
        const response = await fetch(`/api/theft_report_submit.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(reportData),
        });
        return response.json();
    },

    // Staff - incident dashboard
    getIncidents: async (memberId, filters = {}) => {
        const params = new URLSearchParams({ member_id: memberId, ...filters });
        const response = await fetch(`/api/get_incidents.php?${params}`);
        return response.json();
    },

    getIncident: async (memberId, incidentId) => {
        const response = await fetch(`/api/get_incident.php?member_id=${memberId}&id=${incidentId}`);
        return response.json();
    },

    updateIncidentStatus: async (memberId, incidentId, status, extra = {}) => {
        const response = await fetch(`/api/update_incident_status.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, id: incidentId, status, ...extra }),
        });
        return response.json();
    },

    addIncidentUpdate: async (memberId, incidentId, note, extra = {}) => {
        const response = await fetch(`/api/add_incident_update.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, incident_id: incidentId, note, ...extra }),
        });
        return response.json();
    },

    // Lost & Found desk
    getFoundItems: async (memberId, filters = {}) => {
        const params = new URLSearchParams({ member_id: memberId, ...filters });
        const response = await fetch(`/api/found_items_list.php?${params}`);
        return response.json();
    },

    addFoundItem: async (formData) => {
        // formData is a FormData instance (multipart, for the optional photo)
        const response = await fetch(`/api/found_items_add.php`, {
            method: 'POST',
            body: formData,
        });
        return response.json();
    },

    matchFoundItem: async (memberId, foundItemId) => {
        const response = await fetch(`/api/found_items_match.php?member_id=${memberId}&found_item_id=${foundItemId}`);
        return response.json();
    },

    createHandover: async (handoverData) => {
        const response = await fetch(`/api/handover_create.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(handoverData),
        });
        return response.json();
    },

    getHandovers: async (memberId, filters = {}) => {
        const params = new URLSearchParams({ member_id: memberId, ...filters });
        const response = await fetch(`/api/get_handovers.php?${params}`);
        return response.json();
    },

    // Zones admin
    getZonesAdmin: async (memberId) => {
        const response = await fetch(`/api/get_zones_admin.php?member_id=${memberId}`);
        return response.json();
    },

    addZone: async (memberId, zoneData) => {
        const response = await fetch(`/api/add_zone.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, ...zoneData }),
        });
        return response.json();
    },

    updateZone: async (memberId, zoneId, changes) => {
        const response = await fetch(`/api/update_zone.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, id: zoneId, ...changes }),
        });
        return response.json();
    },

    // Commands admin
    getCommandsAdmin: async (memberId) => {
        const response = await fetch(`/api/get_commands_admin.php?member_id=${memberId}`);
        return response.json();
    },

    addCommand: async (memberId, commandData) => {
        const response = await fetch(`/api/add_command.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, ...commandData }),
        });
        return response.json();
    },

    updateCommand: async (memberId, commandId, changes) => {
        const response = await fetch(`/api/update_command.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, id: commandId, ...changes }),
        });
        return response.json();
    },

    // Departments admin
    getDepartments: async (includeInactive = false, memberId) => {
        let url = `/api/get_departments.php?member_id=${memberId}`;
        if (includeInactive) url += `&include_inactive=1`;
        const response = await fetch(url);
        return response.json();
    },

    addDepartment: async (memberId, departmentData) => {
        const response = await fetch(`/api/add_department.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, ...departmentData }),
        });
        return response.json();
    },

    updateDepartment: async (memberId, departmentId, changes) => {
        const response = await fetch(`/api/update_department.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, id: departmentId, ...changes }),
        });
        return response.json();
    },

    getDepartmentHeads: async (memberId, includeHistory = false) => {
        let url = `/api/get_department_heads.php?member_id=${memberId}`;
        if (includeHistory) url += `&include_history=1`;
        const response = await fetch(url);
        return response.json();
    },

    assignDepartmentHead: async (memberId, departmentId, targetMemberId) => {
        const response = await fetch(`/api/assign_department_head.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, department_id: departmentId, target_member_id: targetMemberId }),
        });
        return response.json();
    },

    revokeDepartmentHead: async (memberId, departmentId) => {
        const response = await fetch(`/api/revoke_department_head.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, department_id: departmentId }),
        });
        return response.json();
    },

    // Roster
    getRosterPeriods: async (memberId) => {
        const response = await fetch(`/api/get_roster_period.php?member_id=${memberId}`);
        return response.json();
    },

    getRosterPeriod: async (memberId, periodId) => {
        const response = await fetch(`/api/get_roster_period.php?member_id=${memberId}&id=${periodId}`);
        return response.json();
    },

    createRosterPeriod: async (memberId, periodData) => {
        const response = await fetch(`/api/create_roster_period.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, ...periodData }),
        });
        return response.json();
    },

    saveRosterAssignment: async (memberId, assignmentData) => {
        const response = await fetch(`/api/save_roster_assignment.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, ...assignmentData }),
        });
        return response.json();
    },

    publishRosterPeriod: async (memberId, periodId) => {
        const response = await fetch(`/api/publish_roster_period.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ member_id: memberId, roster_period_id: periodId }),
        });
        return response.json();
    },
};