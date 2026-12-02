<template>
  <div class="admin-root">
    <div class="admin-content">
      <!-- Header Section -->
      <div class="header-section card">
        <div class="header-left-title">
          <div class="title-with-badge">
            <h2>Papan Inisiatif Tim</h2>
            <span class="view-badge">{{
              activeView === "kanban"
                ? "Kanban Board"
                : activeView === "list"
                  ? "List View"
                  : "Gantt Chart"
            }}</span>
          </div>
          <p class="section-desc">
            {{
              activeView === "kanban"
                ? "Pantau dan kelola eksekusi seluruh inisiatif kerja melalui 3 tahapan alur: To Do, In Progress, dan Done."
                : activeView === "list"
                  ? "Tampilan daftar seluruh inisiatif dalam format tabel lengkap."
                  : "Visualisasi timeline seluruh inisiatif berdasarkan tanggal mulai dan tenggat waktu."
            }}
          </p>

          <!-- Scope Notice Badge -->
          <div class="scope-banner" :class="userRoleClass">
            <span class="scope-icon">{{ roleIcon }}</span>
            <span class="scope-text">
              <strong>Scope Akses ({{ auth.user?.role }}):</strong>
              {{ scopeDescription }}
            </span>
          </div>
        </div>

        <div class="header-action-group">
          <button
            v-if="isAdmin"
            class="secondary-btn"
            @click="showBulkModal = true"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Bulk Upload CSV
          </button>
          <button
            class="secondary-btn amber-outline-btn"
            title="Buat Task Lintas Departemen"
            @click="openCrossDeptCreateModal"
          >
            + Task Lintas Dept
          </button>
          <button
            v-if="canCreateInitiative"
            class="primary-btn"
            @click="openAddInitiativeModal"
          >
            + Tambah Card
          </button>
        </div>
      </div>

      <!-- Alert -->
      <div v-if="errorMessage" class="alert alert-error">
        {{ errorMessage }}
      </div>
      <div v-if="successMessage" class="alert alert-success">
        {{ successMessage }}
      </div>

      <!-- Filters & Search Bar -->
      <div class="kanban-filter-card card">
        <div class="search-controls-row">
          <div class="search-input-wrap">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="search-icon"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              v-model="searchQuery"
              type="text"
              class="search-input"
              placeholder="Cari inisiatif, PIC owner, atau Key Result..."
            />
          </div>
        </div>

        <div class="filter-controls-row">
          <!-- Filter Manager (Admin & C-Level) -->
          <div v-if="isAdmin || isCLevel" class="filter-item">
            <label>Filter Manager:</label>
            <select v-model="selectedManagerId" class="filter-select">
              <option value="">
                Semua Manager ({{ availableManagers.length }})
              </option>
              <option v-for="m in availableManagers" :key="m.id" :value="m.id">
                {{ m.name }}
              </option>
            </select>
          </div>

          <div class="filter-item">
            <label>Filter Tim:</label>
            <select v-model="selectedTeamId" class="filter-select">
              <option value="">Semua Tim ({{ availableTeams.length }})</option>
              <option v-for="t in availableTeams" :key="t.id" :value="t.id">
                {{ t.name }}
              </option>
            </select>
          </div>

          <!-- Filter Pegawai / PIC Subordinat -->
          <div v-if="!isTeam && availableOwners.length > 0" class="filter-item">
            <label>Filter Pegawai (PIC):</label>
            <select v-model="selectedOwnerId" class="filter-select">
              <option value="">
                Semua Pegawai ({{ availableOwners.length }})
              </option>
              <option v-for="u in availableOwners" :key="u.id" :value="u.id">
                {{ u.name }} ({{ u.role }})
              </option>
            </select>
          </div>

          <div class="filter-item">
            <label>Filter Key Result:</label>
            <select v-model="selectedKrId" class="filter-select">
              <option value="">
                Semua Key Result ({{ availableKrs.length }})
              </option>
              <option v-for="kr in availableKrs" :key="kr.id" :value="kr.id">
                {{ kr.title }}
              </option>
            </select>
          </div>

          <!-- Filter Bulan / Sprint -->
          <div class="filter-item">
            <label>Filter Bulan / Sprint:</label>
            <select v-model="selectedSprintMonth" class="filter-select">
              <option value="">Semua Bulan / Sprint</option>
              <option v-for="m in availableSprintMonths" :key="m" :value="m">
                {{ formatSprintLabel(m) }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- View Switcher -->
      <div class="view-switcher-bar">
        <button
          :class="['view-switch-btn', { active: activeView === 'kanban' }]"
          @click="activeView = 'kanban'"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
          </svg>
          Kanban
        </button>
        <button
          :class="['view-switch-btn', { active: activeView === 'list' }]"
          @click="activeView = 'list'"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
          List
        </button>
      </div>
    </div>

    <!-- Kanban Board Container -->
    <div v-if="activeView === 'kanban'" class="kanban-board-wrapper">
      <div class="kanban-board">
        <!-- COLUMN 1: TO DO -->
        <div
          class="kanban-column"
          :class="{ 'drop-active': dragOverColumn === 'TODO' }"
          @dragover.prevent="canMoveCards ? (dragOverColumn = 'TODO') : null"
          @dragleave="dragOverColumn = null"
          @drop="canMoveCards ? handleDrop('TODO') : null"
        >
          <div class="column-header todo-head">
            <div class="col-title-wrap">
              <span class="col-dot todo"></span>
              <h4>TO DO</h4>
            </div>
            <span class="col-count-badge">{{ todoList.length }}</span>
          </div>

          <div class="column-cards-list">
            <div v-if="todoList.length === 0" class="kanban-empty-col">
              Belum ada inisiatif di kolom ini
            </div>

            <div
              v-for="ini in todoList"
              :key="ini.id"
              class="kanban-card"
              :class="{
                'task-card-type': ini.isTaskCard && !ini.isCrossDept,
                'ini-card-type': !ini.isTaskCard,
                'cross-dept-card-type': ini.isCrossDept,
              }"
              :draggable="canMoveCards"
              @dragstart="canMoveCards ? handleDragStart(ini) : null"
            >
              <div class="card-top-meta">
                <span
                  v-if="ini.keyResult?.bscPerspective"
                  class="perspective-pill"
                  :class="ini.keyResult.bscPerspective.toLowerCase()"
                >
                  {{ ini.keyResult.bscPerspective }}
                </span>
                <span
                  class="card-kr-badge"
                  :title="ini.keyResult?.title || 'Tanpa KR'"
                >
                  {{ ini.keyResult?.title || "Tanpa KR" }}
                </span>
              </div>

              <div
                style="
                  margin-bottom: 12px;
                  display: flex;
                  flex-wrap: wrap;
                  gap: 4px;
                  align-items: center;
                "
              >
                <span
                  v-if="ini.isCrossDept"
                  class="card-type-pill cross-dept"
                  @click.stop="openCrossDeptModal(ini)"
                >
                  ⚡ Lintas Dept: {{ ini.creatorDept || "?" }} →
                  {{ ini.targetDept || "?" }}
                </span>
                <span v-else-if="ini.isTaskCard" class="card-type-pill task"
                  >Task Individual</span
                >
                <span v-else class="card-type-pill initiative"
                  >Inisiatif Leader</span
                >
                <span
                  v-if="ini.isCrossDept && ini.status === 'NEED_INFO'"
                  class="card-type-pill need-info"
                >
                  ⚠️ NEED INFO
                </span>
              </div>

              <h4 class="card-title">{{ ini.title }}</h4>
              <div v-if="ini.isCrossDept" class="cross-dept-cta-row">
                <button
                  type="button"
                  class="cross-dept-thread-btn"
                  @click.stop="openCrossDeptModal(ini)"
                >
                  🔍 Detail & Diskusi
                </button>
              </div>
              <p v-if="ini.description" class="card-desc">
                {{ ini.description }}
              </p>

              <div class="card-target-row">
                <span v-if="ini.targetValue">
                  <span class="target-label">Target: </span>
                  <strong class="target-val">{{
                    formatTargetValue(
                      ini.targetValue,
                      ini.unit,
                      "",
                      ini.targetType,
                    )
                  }}</strong>
                </span>
              </div>

              <!-- Date Range & Sprint Meta Row -->
              <div
                class="card-dates-sprint-row"
                v-if="
                  ini.startDate || ini.dueDate || ini.sprintMonth || ini.sprint
                "
              >
                <span
                  v-if="ini.sprint?.name || ini.sprintMonth"
                  class="sprint-pill"
                >
                  {{ ini.sprint?.name || formatSprintLabel(ini.sprintMonth) }}
                </span>
                <span
                  v-if="ini.startDate || ini.dueDate"
                  class="date-range-pill"
                  :class="{ overdue: isOverdue(ini) }"
                >
                  {{ formatDateShort(ini.startDate) }} –
                  {{ formatDateShort(ini.dueDate) }}
                </span>
              </div>

              <!-- Tasks summary & Bucket list -->
              <div class="card-tasks-summary" v-if="ini.tasks?.length">
                <div
                  v-if="expandedTaskIniIds.includes(ini.id)"
                  class="tasks-bucket-list"
                  style="
                    margin-top: 8px;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                  "
                >
                  <div
                    v-for="task in ini.tasks"
                    :key="task.id"
                    class="task-bucket-card"
                    style="
                      background: var(--bg-page);
                      border: 1px solid var(--card-border);
                      border-radius: 6px;
                      padding: 6px 8px;
                      font-size: 11px;
                    "
                  >
                    <div
                      style="
                        display: flex;
                        justify-content: space-between;
                        align-items: flex-start;
                        gap: 4px;
                      "
                    >
                      <span style="font-weight: 600; color: #1e293b; flex: 1">{{
                        task.title
                      }}</span>
                      <span
                        class="badge"
                        :class="getStatusClass(task.status)"
                        style="
                          font-size: 9px;
                          padding: 1px 4px;
                          border-radius: 4px;
                        "
                      >
                        {{ task.status }}
                      </span>
                      <button
                        v-if="isAdmin"
                        class="action-btn danger"
                        title="Hapus Task ini"
                        style="
                          padding: 1px 3px;
                          border: none;
                          background: transparent;
                          cursor: pointer;
                          color: #ef4444;
                        "
                        @click.stop="handleDeleteTaskFromBucket(task, ini)"
                      >
                        <svg
                          width="12px"
                          height="12px"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          color="red"
                        >
                          <path
                            d="M16 6V5.2C16 4.0799 16 3.51984 15.782 3.09202C15.5903 2.71569 15.2843 2.40973 14.908 2.21799C14.4802 2 13.9201 2 12.8 2H11.2C10.0799 2 9.51984 2 9.09202 2.21799C8.71569 2.40973 8.40973 2.71569 8.21799 3.09202C8 3.51984 8 4.0799 8 5.2V6M3 6H21M19 6V17.2C19 18.8802 19 19.7202 18.673 20.362C18.3854 20.9265 17.9265 21.3854 17.362 21.673C16.7202 22 15.8802 22 14.2 22H9.8C8.11984 22 7.27976 22 6.63803 21.673C6.07354 21.3854 5.6146 20.9265 5.32698 20.362C5 19.7202 5 18.8802 5 17.2V6"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </button>
                    </div>

                    <div
                      style="
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-top: 4px;
                        color: #64748b;
                        font-size: 10px;
                      "
                    >
                      <span>
                        PIC: <strong>{{ getTaskAssigneeName(task) }}</strong>
                      </span>
                      <span>
                        {{
                          formatProgressRange(
                            task.currentValue,
                            task.targetValue,
                            task.unit,
                            task.targetType,
                          )
                        }}
                      </span>
                    </div>

                    <div
                      v-if="task.sprint?.name || task.sprintMonth"
                      style="margin-top: 2px; font-size: 9px; color: #0284c7"
                    >
                      Sprint:
                      {{
                        task.sprint?.name || formatSprintLabel(task.sprintMonth)
                      }}
                    </div>
                  </div>
                </div>
              </div>

              <div class="card-footer-meta">
                <div class="card-team-owner">
                  <span class="team-tag">{{ ini.team?.name }}</span>
                  <span v-if="ini.owner?.name" class="owner-tag">
                    {{ ini.owner.name }}
                  </span>
                </div>
              </div>

              <!-- Card Action Buttons -->
              <div v-if="canMoveCards || isAdmin" class="card-hover-actions">
                <div class="left-actions">
                  <button
                    v-if="!ini.isTaskCard && canManageInitiative(ini)"
                    class="action-btn"
                    title="Tambah Task"
                    @click="openAddTaskModal(ini)"
                  >
                    + Task
                  </button>
                  <button
                    v-if="canManageInitiative(ini)"
                    class="action-btn"
                    title="Edit Inisiatif"
                    @click="openEditInitiativeModal(ini)"
                  >
                    <svg
                      width="14px"
                      height="14px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M2.87601 18.1156C2.92195 17.7021 2.94493 17.4954 3.00748 17.3022C3.06298 17.1307 3.1414 16.9676 3.24061 16.8171C3.35242 16.6475 3.49952 16.5005 3.7937 16.2063L17 3C18.1046 1.89543 19.8954 1.89543 21 3C22.1046 4.10457 22.1046 5.89543 21 7L7.7937 20.2063C7.49951 20.5005 7.35242 20.6475 7.18286 20.7594C7.03242 20.8586 6.86926 20.937 6.69782 20.9925C6.50457 21.055 6.29783 21.078 5.88434 21.124L2.49997 21.5L2.87601 18.1156Z"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    v-if="isAdmin"
                    class="action-btn danger"
                    :title="ini.isTaskCard ? 'Hapus Task' : 'Hapus Inisiatif'"
                    @click.stop="handleDelete(ini)"
                  >
                    <svg
                      width="14px"
                      height="14px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      color="red"
                    >
                      <path
                        d="M16 6V5.2C16 4.0799 16 3.51984 15.782 3.09202C15.5903 2.71569 15.2843 2.40973 14.908 2.21799C14.4802 2 13.9201 2 12.8 2H11.2C10.0799 2 9.51984 2 9.09202 2.21799C8.71569 2.40973 8.40973 2.71569 8.21799 3.09202C8 3.51984 8 4.0799 8 5.2V6M3 6H21M19 6V17.2C19 18.8802 19 19.7202 18.673 20.362C18.3854 20.9265 17.9265 21.3854 17.362 21.673C16.7202 22 15.8802 22 14.2 22H9.8C8.11984 22 7.27976 22 6.63803 21.673C6.07354 21.3854 5.6146 20.9265 5.32698 20.362C5 19.7202 5 18.8802 5 17.2V6"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                </div>
                <div v-if="canMoveCards" class="move-actions">
                  <button
                    class="move-btn"
                    title="Pindah ke In Progress"
                    @click="moveCard(ini.id, 'IN_PROGRESS')"
                  >
                    Maju
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- COLUMN 2: IN PROGRESS -->
        <div
          class="kanban-column"
          :class="{ 'drop-active': dragOverColumn === 'IN_PROGRESS' }"
          @dragover.prevent="
            canMoveCards ? (dragOverColumn = 'IN_PROGRESS') : null
          "
          @dragleave="dragOverColumn = null"
          @drop="canMoveCards ? handleDrop('IN_PROGRESS') : null"
        >
          <div class="column-header progress-head">
            <div class="col-title-wrap">
              <span class="col-dot progress"></span>
              <h4>IN PROGRESS</h4>
            </div>
            <span class="col-count-badge">{{ inProgressList.length }}</span>
          </div>

          <div class="column-cards-list">
            <div v-if="inProgressList.length === 0" class="kanban-empty-col">
              Tidak ada inisiatif yang sedang berjalan
            </div>

            <div
              v-for="ini in inProgressList"
              :key="ini.id"
              class="kanban-card card-in-progress"
              :class="{
                'task-card-type': ini.isTaskCard && !ini.isCrossDept,
                'ini-card-type': !ini.isTaskCard,
                'cross-dept-card-type': ini.isCrossDept,
              }"
              :draggable="canMoveCards"
              @dragstart="canMoveCards ? handleDragStart(ini) : null"
            >
              <div class="card-top-meta">
                <span
                  class="card-kr-badge"
                  :title="ini.keyResult?.title || 'Tanpa KR'"
                >
                  {{ ini.keyResult?.title || "Tanpa KR" }}
                </span>
                <span
                  v-if="ini.keyResult?.bscPerspective"
                  class="perspective-pill"
                  :class="ini.keyResult.bscPerspective.toLowerCase()"
                >
                  {{ ini.keyResult.bscPerspective }}
                </span>
              </div>
              <div
                style="
                  margin-bottom: 12px;
                  display: flex;
                  flex-wrap: wrap;
                  gap: 4px;
                  align-items: center;
                "
              >
                <span
                  v-if="ini.isCrossDept"
                  class="card-type-pill cross-dept"
                  @click.stop="openCrossDeptModal(ini)"
                >
                  ⚡ Lintas Dept: {{ ini.creatorDept || "?" }} →
                  {{ ini.targetDept || "?" }}
                </span>
                <span v-else-if="ini.isTaskCard" class="card-type-pill task"
                  >Task Individual</span
                >
                <span v-else class="card-type-pill initiative"
                  >Inisiatif Leader</span
                >
                <span
                  v-if="ini.isCrossDept && ini.status === 'NEED_INFO'"
                  class="card-type-pill need-info"
                >
                  ⚠️ NEED INFO
                </span>
              </div>
              <h4 class="card-title">{{ ini.title }}</h4>
              <div v-if="ini.isCrossDept" class="cross-dept-cta-row">
                <button
                  type="button"
                  class="cross-dept-thread-btn"
                  @click.stop="openCrossDeptModal(ini)"
                >
                  🔍 Detail & Diskusi
                </button>
              </div>
              <p v-if="ini.description" class="card-desc">
                {{ ini.description }}
              </p>

              <div class="card-target-row">
                <span v-if="ini.targetValue">
                  <span class="target-label">Target: </span>
                  <strong class="target-val">{{
                    formatTargetValue(
                      ini.targetValue,
                      ini.unit,
                      "",
                      ini.targetType,
                    )
                  }}</strong>
                </span>
              </div>

              <!-- Date Range & Sprint Meta Row -->
              <div
                class="card-dates-sprint-row"
                v-if="
                  ini.startDate || ini.dueDate || ini.sprintMonth || ini.sprint
                "
              >
                <span
                  v-if="ini.sprint?.name || ini.sprintMonth"
                  class="sprint-pill"
                >
                  {{ ini.sprint?.name || formatSprintLabel(ini.sprintMonth) }}
                </span>
                <span
                  v-if="ini.startDate || ini.dueDate"
                  class="date-range-pill"
                  :class="{ overdue: isOverdue(ini) }"
                >
                  {{ formatDateShort(ini.startDate) }} –
                  {{ formatDateShort(ini.dueDate) }}
                </span>
              </div>

              <!-- Tasks summary & Bucket list -->
              <div class="card-tasks-summary" v-if="ini.tasks?.length">
                <div
                  v-if="expandedTaskIniIds.includes(ini.id)"
                  class="tasks-bucket-list"
                  style="
                    margin-top: 8px;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                  "
                >
                  <div
                    v-for="task in ini.tasks"
                    :key="task.id"
                    class="task-bucket-card"
                    style="
                      background: var(--bg-page);
                      border: 1px solid var(--card-border);
                      border-radius: 6px;
                      padding: 6px 8px;
                      font-size: 11px;
                    "
                  >
                    <div
                      style="
                        display: flex;
                        justify-content: space-between;
                        align-items: flex-start;
                        gap: 4px;
                      "
                    >
                      <span style="font-weight: 600; color: #1e293b; flex: 1">{{
                        task.title
                      }}</span>
                      <span
                        class="badge"
                        :class="getStatusClass(task.status)"
                        style="
                          font-size: 9px;
                          padding: 1px 4px;
                          border-radius: 4px;
                        "
                      >
                        {{ task.status }}
                      </span>
                      <button
                        v-if="isAdmin"
                        class="action-btn danger"
                        title="Hapus Task ini"
                        style="
                          padding: 1px 3px;
                          border: none;
                          background: transparent;
                          cursor: pointer;
                          color: #ef4444;
                        "
                        @click.stop="handleDeleteTaskFromBucket(task, ini)"
                      >
                        <svg
                          width="12px"
                          height="12px"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          color="red"
                        >
                          <path
                            d="M16 6V5.2C16 4.0799 16 3.51984 15.782 3.09202C15.5903 2.71569 15.2843 2.40973 14.908 2.21799C14.4802 2 13.9201 2 12.8 2H11.2C10.0799 2 9.51984 2 9.09202 2.21799C8.71569 2.40973 8.40973 2.71569 8.21799 3.09202C8 3.51984 8 4.0799 8 5.2V6M3 6H21M19 6V17.2C19 18.8802 19 19.7202 18.673 20.362C18.3854 20.9265 17.9265 21.3854 17.362 21.673C16.7202 22 15.8802 22 14.2 22H9.8C8.11984 22 7.27976 22 6.63803 21.673C6.07354 21.3854 5.6146 20.9265 5.32698 20.362C5 19.7202 5 18.8802 5 17.2V6"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </button>
                    </div>

                    <div
                      style="
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-top: 4px;
                        color: #64748b;
                        font-size: 10px;
                      "
                    >
                      <span>
                        PIC: <strong>{{ getTaskAssigneeName(task) }}</strong>
                      </span>
                      <span>
                        {{
                          formatProgressRange(
                            task.currentValue,
                            task.targetValue,
                            task.unit,
                            task.targetType,
                          )
                        }}
                      </span>
                    </div>

                    <div
                      v-if="task.sprint?.name || task.sprintMonth"
                      style="margin-top: 2px; font-size: 9px; color: #0284c7"
                    >
                      Sprint:
                      {{
                        task.sprint?.name || formatSprintLabel(task.sprintMonth)
                      }}
                    </div>
                  </div>
                </div>
              </div>
              <div class="card-footer-meta">
                <div class="card-team-owner">
                  <span class="team-tag">{{ ini.team?.name }}</span>
                  <span v-if="ini.owner?.name" class="owner-tag">
                    {{ ini.owner.name }}
                  </span>
                </div>
              </div>

              <!-- Card Action Buttons -->
              <div v-if="canMoveCards || isAdmin" class="card-hover-actions">
                <div class="left-actions">
                  <button
                    v-if="!ini.isTaskCard && canManageInitiative(ini)"
                    class="action-btn"
                    title="Tambah Task"
                    @click="openAddTaskModal(ini)"
                  >
                    + Task
                  </button>
                  <button
                    v-if="canManageInitiative(ini)"
                    class="action-btn"
                    title="Edit Inisiatif"
                    @click="openEditInitiativeModal(ini)"
                  >
                    <svg
                      width="14px"
                      height="14px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M2.87601 18.1156C2.92195 17.7021 2.94493 17.4954 3.00748 17.3022C3.06298 17.1307 3.1414 16.9676 3.24061 16.8171C3.35242 16.6475 3.49952 16.5005 3.7937 16.2063L17 3C18.1046 1.89543 19.8954 1.89543 21 3C22.1046 4.10457 22.1046 5.89543 21 7L7.7937 20.2063C7.49951 20.5005 7.35242 20.6475 7.18286 20.7594C7.03242 20.8586 6.86926 20.937 6.69782 20.9925C6.50457 21.055 6.29783 21.078 5.88434 21.124L2.49997 21.5L2.87601 18.1156Z"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    v-if="isAdmin"
                    class="action-btn danger"
                    :title="ini.isTaskCard ? 'Hapus Task' : 'Hapus Inisiatif'"
                    @click.stop="handleDelete(ini)"
                  >
                    <svg
                      width="14px"
                      height="14px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      color="red"
                    >
                      <path
                        d="M16 6V5.2C16 4.0799 16 3.51984 15.782 3.09202C15.5903 2.71569 15.2843 2.40973 14.908 2.21799C14.4802 2 13.9201 2 12.8 2H11.2C10.0799 2 9.51984 2 9.09202 2.21799C8.71569 2.40973 8.40973 2.71569 8.21799 3.09202C8 3.51984 8 4.0799 8 5.2V6M3 6H21M19 6V17.2C19 18.8802 19 19.7202 18.673 20.362C18.3854 20.9265 17.9265 21.3854 17.362 21.673C16.7202 22 15.8802 22 14.2 22H9.8C8.11984 22 7.27976 22 6.63803 21.673C6.07354 21.3854 5.6146 20.9265 5.32698 20.362C5 19.7202 5 18.8802 5 17.2V6"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                </div>
                <div v-if="canMoveCards" class="move-actions">
                  <button
                    class="move-btn"
                    title="Kembalikan ke To Do"
                    @click="moveCard(ini.id, 'TODO')"
                  >
                    Mundur
                  </button>
                  <button
                    class="move-btn primary"
                    title="Selesaikan ke Done"
                    @click="moveCard(ini.id, 'DONE')"
                  >
                    Selesai
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- COLUMN 3: DONE -->
        <div
          class="kanban-column"
          :class="{ 'drop-active': dragOverColumn === 'DONE' }"
          @dragover.prevent="canMoveCards ? (dragOverColumn = 'DONE') : null"
          @dragleave="dragOverColumn = null"
          @drop="canMoveCards ? handleDrop('DONE') : null"
        >
          <div class="column-header done-head">
            <div class="col-title-wrap">
              <span class="col-dot done"></span>
              <h4>DONE</h4>
            </div>
            <span class="col-count-badge">{{ doneList.length }}</span>
          </div>

          <div class="column-cards-list">
            <div v-if="doneList.length === 0" class="kanban-empty-col">
              Belum ada inisiatif yang selesai
            </div>

            <div
              v-for="ini in doneList"
              :key="ini.id"
              class="kanban-card card-done"
              :class="{
                'task-card-type': ini.isTaskCard && !ini.isCrossDept,
                'ini-card-type': !ini.isTaskCard,
                'cross-dept-card-type': ini.isCrossDept,
              }"
              :draggable="canMoveCards"
              @dragstart="canMoveCards ? handleDragStart(ini) : null"
            >
              <div class="card-top-meta">
                <span
                  class="card-kr-badge"
                  :title="ini.keyResult?.title || 'Tanpa KR'"
                >
                  {{ ini.keyResult?.title || "Tanpa KR" }}
                </span>
                <span class="completed-checkmark-badge">Selesai</span>
              </div>

              <div
                style="
                  margin-bottom: 12px;
                  display: flex;
                  flex-wrap: wrap;
                  gap: 4px;
                  align-items: center;
                "
              >
                <span
                  v-if="ini.isCrossDept"
                  class="card-type-pill cross-dept"
                  @click.stop="openCrossDeptModal(ini)"
                >
                  ⚡ Lintas Dept: {{ ini.creatorDept || "?" }} →
                  {{ ini.targetDept || "?" }}
                </span>
                <span v-else-if="ini.isTaskCard" class="card-type-pill task"
                  >Task Individual</span
                >
                <span v-else class="card-type-pill initiative"
                  >Inisiatif Leader</span
                >
              </div>

              <h4 class="card-title text-done">{{ ini.title }}</h4>
              <div v-if="ini.isCrossDept" class="cross-dept-cta-row">
                <button
                  type="button"
                  class="cross-dept-thread-btn"
                  @click.stop="openCrossDeptModal(ini)"
                >
                  🔍 Detail & Diskusi
                </button>
              </div>
              <p v-if="ini.description" class="card-desc">
                {{ ini.description }}
              </p>

              <div class="card-target-row">
                <span v-if="ini.targetValue">
                  <span class="target-label">Target: </span>
                  <strong class="target-val">{{
                    formatTargetValue(
                      ini.targetValue,
                      ini.unit,
                      "",
                      ini.targetType,
                    )
                  }}</strong>
                </span>
              </div>

              <!-- Date Range & Sprint Meta Row -->
              <div
                class="card-dates-sprint-row"
                v-if="
                  ini.startDate || ini.dueDate || ini.sprintMonth || ini.sprint
                "
              >
                <span
                  v-if="ini.sprint?.name || ini.sprintMonth"
                  class="sprint-pill"
                >
                  {{ ini.sprint?.name || formatSprintLabel(ini.sprintMonth) }}
                </span>
                <span
                  v-if="ini.startDate || ini.dueDate"
                  class="date-range-pill"
                  :class="{ overdue: isOverdue(ini) }"
                >
                  {{ formatDateShort(ini.startDate) }} –
                  {{ formatDateShort(ini.dueDate) }}
                </span>
              </div>

              <!-- Achieved Value Row for DONE cards -->
              <div
                class="card-achieved-row"
                v-if="ini.kanbanStatus === 'DONE' || ini.achievedValue !== null"
              >
                <span class="achieved-label">Capaian Akhir:</span>
                <strong class="achieved-val">
                  {{
                    formatTargetValue(
                      ini.achievedValue ?? ini.currentValue,
                      ini.unit,
                    )
                  }}
                  /
                  {{
                    formatTargetValue(
                      ini.targetValue,
                      ini.unit,
                      "",
                      ini.targetType,
                    )
                  }}
                  ({{ calculateAchievedPercent(ini) }}%)
                </strong>
              </div>
              <!-- Tasks summary & Bucket list -->
              <div class="card-tasks-summary" v-if="ini.tasks?.length">
                <div
                  class="task-count-tag"
                  @click.stop="toggleTasksExpand(ini.id)"
                  style="
                    cursor: pointer;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    width: 100%;
                    font-weight: 500;
                  "
                  title="Klik untuk membuka/menutup daftar Task Individual"
                >
                  <span>
                    {{ ini.tasks.length }} Task ({{
                      getCompletedTasksCount(ini)
                    }}/{{ ini.tasks.length }} selesai)
                  </span>
                  <span style="font-size: 10px; margin-left: 6px">
                    {{ expandedTaskIniIds.includes(ini.id) ? "Hide" : "Show" }}
                  </span>
                </div>

                <div
                  v-if="expandedTaskIniIds.includes(ini.id)"
                  class="tasks-bucket-list"
                  style="
                    margin-top: 8px;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                  "
                >
                  <div
                    v-for="task in ini.tasks"
                    :key="task.id"
                    class="task-bucket-card"
                    style="
                      background: var(--bg-page);
                      border: 1px solid var(--card-border);
                      border-radius: 6px;
                      padding: 6px 8px;
                      font-size: 11px;
                    "
                  >
                    <div
                      style="
                        display: flex;
                        justify-content: space-between;
                        align-items: flex-start;
                        gap: 4px;
                      "
                    >
                      <span style="font-weight: 600; color: #1e293b; flex: 1">{{
                        task.title
                      }}</span>
                      <span
                        class="badge"
                        :class="getStatusClass(task.status)"
                        style="
                          font-size: 9px;
                          padding: 1px 4px;
                          border-radius: 4px;
                        "
                      >
                        {{ task.status }}
                      </span>
                      <button
                        v-if="isAdmin"
                        class="action-btn danger"
                        title="Hapus Task ini"
                        style="
                          padding: 1px 3px;
                          border: none;
                          background: transparent;
                          cursor: pointer;
                          color: #ef4444;
                        "
                        @click.stop="handleDeleteTaskFromBucket(task, ini)"
                      >
                        <svg
                          width="12px"
                          height="12px"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          color="red"
                        >
                          <path
                            d="M16 6V5.2C16 4.0799 16 3.51984 15.782 3.09202C15.5903 2.71569 15.2843 2.40973 14.908 2.21799C14.4802 2 13.9201 2 12.8 2H11.2C10.0799 2 9.51984 2 9.09202 2.21799C8.71569 2.40973 8.40973 2.71569 8.21799 3.09202C8 3.51984 8 4.0799 8 5.2V6M3 6H21M19 6V17.2C19 18.8802 19 19.7202 18.673 20.362C18.3854 20.9265 17.9265 21.3854 17.362 21.673C16.7202 22 15.8802 22 14.2 22H9.8C8.11984 22 7.27976 22 6.63803 21.673C6.07354 21.3854 5.6146 20.9265 5.32698 20.362C5 19.7202 5 18.8802 5 17.2V6"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </button>
                    </div>

                    <div
                      style="
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-top: 4px;
                        color: #64748b;
                        font-size: 10px;
                      "
                    >
                      <span>
                        PIC:
                        <strong>{{ getTaskAssigneeName(task) }}</strong>
                      </span>
                      <span>
                        {{
                          formatProgressRange(
                            task.currentValue,
                            task.targetValue,
                            task.unit,
                            task.targetType,
                          )
                        }}
                      </span>
                    </div>

                    <div
                      v-if="task.sprint?.name || task.sprintMonth"
                      style="margin-top: 2px; font-size: 9px; color: #0284c7"
                    >
                      Sprint:
                      {{
                        task.sprint?.name || formatSprintLabel(task.sprintMonth)
                      }}
                    </div>
                  </div>
                </div>
              </div>

              <div class="card-footer-meta">
                <div class="card-team-owner">
                  <span class="team-tag">{{ ini.team?.name }}</span>
                  <span v-if="ini.owner?.name" class="owner-tag">
                    {{ ini.owner.name }}
                  </span>
                </div>
              </div>

              <!-- Card Action Buttons -->
              <div v-if="canMoveCards || isAdmin" class="card-hover-actions">
                <div class="left-actions">
                  <button
                    v-if="!ini.isTaskCard && canManageInitiative(ini)"
                    class="action-btn"
                    title="Tambah Task"
                    @click="openAddTaskModal(ini)"
                  >
                    + Task
                  </button>
                  <button
                    v-if="canManageInitiative(ini)"
                    class="action-btn"
                    title="Edit"
                    @click="openEditInitiativeModal(ini)"
                  >
                    <svg
                      width="14px"
                      height="14px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M2.87601 18.1156C2.92195 17.7021 2.94493 17.4954 3.00748 17.3022C3.06298 17.1307 3.1414 16.9676 3.24061 16.8171C3.35242 16.6475 3.49952 16.5005 3.7937 16.2063L17 3C18.1046 1.89543 19.8954 1.89543 21 3C22.1046 4.10457 22.1046 5.89543 21 7L7.7937 20.2063C7.49951 20.5005 7.35242 20.6475 7.18286 20.7594C7.03242 20.8586 6.86926 20.937 6.69782 20.9925C6.50457 21.055 6.29783 21.078 5.88434 21.124L2.49997 21.5L2.87601 18.1156Z"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    v-if="isAdmin"
                    class="action-btn danger"
                    :title="ini.isTaskCard ? 'Hapus Task' : 'Hapus Inisiatif'"
                    @click.stop="handleDelete(ini)"
                  >
                    <svg
                      width="14px"
                      height="14px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      color="red"
                    >
                      <path
                        d="M16 6V5.2C16 4.0799 16 3.51984 15.782 3.09202C15.5903 2.71569 15.2843 2.40973 14.908 2.21799C14.4802 2 13.9201 2 12.8 2H11.2C10.0799 2 9.51984 2 9.09202 2.21799C8.71569 2.40973 8.40973 2.71569 8.21799 3.09202C8 3.51984 8 4.0799 8 5.2V6M3 6H21M19 6V17.2C19 18.8802 19 19.7202 18.673 20.362C18.3854 20.9265 17.9265 21.3854 17.362 21.673C16.7202 22 15.8802 22 14.2 22H9.8C8.11984 22 7.27976 22 6.63803 21.673C6.07354 21.3854 5.6146 20.9265 5.32698 20.362C5 19.7202 5 18.8802 5 17.2V6"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                </div>
                <div v-if="canMoveCards" class="move-actions">
                  <button
                    class="move-btn"
                    title="Pindah ke In Progress"
                    @click="moveCard(ini.id, 'IN_PROGRESS')"
                  >
                    Buka Kembali
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- COLUMN 4: DROP -->
        <div
          class="kanban-column"
          :class="{ 'drop-active': dragOverColumn === 'DROP' }"
          @dragover.prevent="canMoveCards ? (dragOverColumn = 'DROP') : null"
          @dragleave="dragOverColumn = null"
          @drop="canMoveCards ? handleDrop('DROP') : null"
        >
          <div class="column-header drop-head">
            <div class="col-title-wrap">
              <span class="col-dot drop"></span>
              <h4>DROP</h4>
            </div>
            <span class="col-count-badge">{{ dropList.length }}</span>
          </div>

          <div class="column-cards-list">
            <div v-if="dropList.length === 0" class="kanban-empty-col">
              Belum ada inisiatif yang dibatalkan
            </div>

            <div
              v-for="ini in dropList"
              :key="ini.id"
              class="kanban-card card-drop"
              :class="{
                'task-card-type': ini.isTaskCard && !ini.isCrossDept,
                'ini-card-type': !ini.isTaskCard,
                'cross-dept-card-type': ini.isCrossDept,
              }"
              :draggable="canMoveCards"
              @dragstart="canMoveCards ? handleDragStart(ini) : null"
            >
              <div class="card-top-meta">
                <span
                  class="card-kr-badge"
                  :title="ini.keyResult?.title || 'Tanpa KR'"
                >
                  {{ ini.keyResult?.title || "Tanpa KR" }}
                </span>
                <span class="dropped-badge">Drop</span>
              </div>

              <div
                style="
                  margin-bottom: 12px;
                  display: flex;
                  flex-wrap: wrap;
                  gap: 4px;
                  align-items: center;
                "
              >
                <span
                  v-if="ini.isCrossDept"
                  class="card-type-pill cross-dept"
                  @click.stop="openCrossDeptModal(ini)"
                >
                  ⚡ Lintas Dept: {{ ini.creatorDept || "?" }} →
                  {{ ini.targetDept || "?" }}
                </span>
                <span v-else-if="ini.isTaskCard" class="card-type-pill task"
                  >Task Individual</span
                >
                <span v-else class="card-type-pill initiative"
                  >Inisiatif Leader</span
                >
              </div>

              <h4 class="card-title text-drop">{{ ini.title }}</h4>
              <div v-if="ini.isCrossDept" class="cross-dept-cta-row">
                <button
                  type="button"
                  class="cross-dept-thread-btn"
                  @click.stop="openCrossDeptModal(ini)"
                >
                  🔍 Detail & Diskusi
                </button>
              </div>
              <p v-if="ini.description" class="card-desc">
                {{ ini.description }}
              </p>

              <div class="card-target-row">
                <span v-if="ini.targetValue">
                  <span class="target-label">Target: </span>
                  <strong class="target-val">{{
                    formatTargetValue(
                      ini.targetValue,
                      ini.unit,
                      "",
                      ini.targetType,
                    )
                  }}</strong>
                </span>
              </div>

              <div class="card-footer-meta">
                <div class="card-team-owner">
                  <span class="team-tag">{{ ini.team?.name }}</span>
                  <span v-if="ini.owner?.name" class="owner-tag">
                    {{ ini.owner.name }}
                  </span>
                </div>
              </div>

              <!-- Card Action Buttons -->
              <div v-if="canMoveCards || isAdmin" class="card-hover-actions">
                <div class="left-actions">
                  <button
                    v-if="!ini.isTaskCard && canManageInitiative(ini)"
                    class="action-btn"
                    title="Tambah Task"
                    @click="openAddTaskModal(ini)"
                  >
                    + Task
                  </button>
                  <button
                    v-if="canManageInitiative(ini)"
                    class="action-btn"
                    title="Edit"
                    @click="openEditInitiativeModal(ini)"
                  >
                    <svg
                      width="14px"
                      height="14px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M2.87601 18.1156C2.92195 17.7021 2.94493 17.4954 3.00748 17.3022C3.06298 17.1307 3.1414 16.9676 3.24061 16.8171C3.35242 16.6475 3.49952 16.5005 3.7937 16.2063L17 3C18.1046 1.89543 19.8954 1.89543 21 3C22.1046 4.10457 22.1046 5.89543 21 7L7.7937 20.2063C7.49951 20.5005 7.35242 20.6475 7.18286 20.7594C7.03242 20.8586 6.86926 20.937 6.69782 20.9925C6.50457 21.055 6.29783 21.078 5.88434 21.124L2.49997 21.5L2.87601 18.1156Z"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    v-if="isAdmin"
                    class="action-btn danger"
                    :title="ini.isTaskCard ? 'Hapus Task' : 'Hapus Inisiatif'"
                    @click.stop="handleDelete(ini)"
                  >
                    <svg
                      width="14px"
                      height="14px"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      color="red"
                    >
                      <path
                        d="M16 6V5.2C16 4.0799 16 3.51984 15.782 3.09202C15.5903 2.71569 15.2843 2.40973 14.908 2.21799C14.4802 2 13.9201 2 12.8 2H11.2C10.0799 2 9.51984 2 9.09202 2.21799C8.71569 2.40973 8.40973 2.71569 8.21799 3.09202C8 3.51984 8 4.0799 8 5.2V6M3 6H21M19 6V17.2C19 18.8802 19 19.7202 18.673 20.362C18.3854 20.9265 17.9265 21.3854 17.362 21.673C16.7202 22 15.8802 22 14.2 22H9.8C8.11984 22 7.27976 22 6.63803 21.673C6.07354 21.3854 5.6146 20.9265 5.32698 20.362C5 19.7202 5 18.8802 5 17.2V6"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </button>
                </div>
                <div v-if="canMoveCards" class="move-actions">
                  <button
                    class="move-btn"
                    title="Pindah ke To Do"
                    @click="moveCard(ini.id, 'TODO')"
                  >
                    Aktifkan Kembali
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Alternative Views -->
    <InitiativesList
      v-else-if="activeView === 'list'"
      :initiatives="filteredInitiatives"
      @open-cross-dept="openCrossDeptModal"
      @progress-updated="fetchInitiatives"
    />

    <InitiativesGantt
      v-else-if="activeView === 'gantt'"
      :initiatives="filteredInitiatives"
    />

    <!-- ─── MODAL: Add/Edit Initiative ─── -->
    <div
      v-if="showInitiativeModal"
      class="modal-overlay"
      @click.self="showInitiativeModal = false"
    >
      <div class="modal-box">
        <div class="modal-header">
          <h3>{{ editingInitiative ? "Edit" : "Tambah" }} Card</h3>
          <button class="modal-close-btn" @click="showInitiativeModal = false">
            &times;
          </button>
        </div>
        <div class="modal-body-scroll">
          <div
            v-if="errorMessage"
            class="alert alert-error"
            style="
              background: #fee2e2;
              border: 1px solid #fca5a5;
              color: #991b1b;
              padding: 10px 14px;
              border-radius: 6px;
              font-size: 13px;
              margin-bottom: 14px;
            "
          >
            {{ errorMessage }}
          </div>

          <!-- Selector Jenis Card saat Tambah Card Baru -->
          <div v-if="!editingInitiative" style="margin-bottom: 16px">
            <label style="font-weight: 600; color: #0f172a">Jenis Card *</label>
            <select
              v-model="cardType"
              class="form-input"
              style="
                background: var(--bg-page);
                border-color: #0ea5e9;
                font-weight: 600;
              "
            >
              <option value="INISIATIF">Inisiatif</option>
              <option value="TASK">Task Individual</option>
              <option value="CROSS_DEPT">
                Task Lintas Departemen (Cross-Dept)
              </option>
            </select>
          </div>

          <!-- FORM CARD: INISIATIF -->
          <template v-if="cardType === 'INISIATIF'">
            <label>Judul Inisiatif *</label>
            <input
              v-model="initiativeForm.title"
              class="form-input"
              placeholder="Contoh: Optimalisasi query database..."
            />

            <label>Parent Key Result (Opsional)</label>
            <SearchableSelect
              v-model="initiativeForm.keyResultId"
              :options="krFormOptions"
              placeholder="-- Tidak terhubung KR --"
              empty-label="-- Tidak terhubung KR --"
              search-placeholder="Cari Key Result atau Objective..."
              no-result-label="Key Result tidak ditemukan"
            />

            <label>Tim / Departemen *</label>
            <input
              v-model="teamSearch"
              type="text"
              class="form-input"
              style="margin-bottom: 6px"
              placeholder="Cari departemen / tim..."
            />
            <select v-model="initiativeForm.teamId" class="form-input">
              <option value="">-- Pilih Tim / Departemen --</option>
              <option
                v-for="team in filteredTeams"
                :key="team.id"
                :value="team.id"
              >
                {{ team.name }}
              </option>
            </select>

            <label>PIC / Owner Inisiatif *</label>
            <div v-if="!editingInitiative">
              <input
                v-model="userSearch"
                type="text"
                class="form-input search-mini"
                style="margin-bottom: 6px"
                placeholder="Cari PIC / Owner..."
              />
              <div class="pic-checkbox-box">
                <label
                  v-for="user in filteredUsers"
                  :key="user.id"
                  class="pic-check-item"
                >
                  <input
                    type="checkbox"
                    :value="user.id"
                    v-model="initiativeForm.ownerIds"
                  />
                  <span
                    >{{ user.name }}
                    <small class="text-muted"
                      >({{ user.position || user.role }})</small
                    ></span
                  >
                </label>
                <div
                  v-if="filteredUsers.length === 0"
                  class="p-2 text-muted text-sm"
                >
                  Tidak ada anggota ditemukan
                </div>
              </div>
              <div
                v-if="
                  initiativeForm.ownerIds && initiativeForm.ownerIds.length > 1
                "
                class="multi-pic-info-note"
              >
                <strong
                  >{{ initiativeForm.ownerIds.length }} PIC dipilih:</strong
                >
                1 card inisiatif terpisah akan dibuat untuk masing-masing PIC di
                bucket mereka masing-masing.
              </div>
            </div>
            <div v-else>
              <input
                v-model="userSearch"
                type="text"
                class="form-input search-mini"
                style="margin-bottom: 6px"
                placeholder="Cari PIC / Owner..."
              />
              <select v-model="initiativeForm.ownerId" class="form-input">
                <option value="">-- Pilih PIC / Owner --</option>
                <option
                  v-for="user in filteredUsers"
                  :key="user.id"
                  :value="user.id"
                >
                  {{ user.name }} ({{ user.position || user.role }})
                </option>
              </select>
            </div>

            <UnitTargetInput
              v-model:targetValue="initiativeForm.targetValue"
              v-model:unit="initiativeForm.unit"
              v-model:targetType="initiativeForm.targetType"
              :required="true"
            />

            <div class="form-row-2">
              <div v-if="availableSprints.length > 0">
                <label>Siklus Sprint</label>
                <select
                  v-model="initiativeForm.sprintId"
                  class="form-input"
                  @change="onInitiativeSprintChange"
                >
                  <option value="">
                    -- Otomatis (Sesuai Tanggal / Sprint Berjalan) --
                  </option>
                  <option
                    v-for="s in availableSprints"
                    :key="s.id"
                    :value="s.id"
                  >
                    {{ s.name }} ({{ formatDateShort(s.startDate) }} -
                    {{ formatDateShort(s.endDate) }})
                    {{ s.status === "ACTIVE" ? "Berjalan" : "" }}
                  </option>
                </select>
              </div>
              <div>
                <label>Bulan / Label Sprint</label>
                <input
                  v-model="initiativeForm.sprintMonth"
                  type="text"
                  class="form-input"
                  placeholder="Contoh: 2026-10 atau Sprint Oktober 2026"
                />
              </div>
            </div>

            <div class="form-row-2">
              <div>
                <label>Tanggal Mulai *</label>
                <input
                  v-model="initiativeForm.startDate"
                  type="date"
                  class="form-input"
                  required
                />
              </div>
              <div>
                <label>Target Tenggat Waktu (Due Date) *</label>
                <input
                  v-model="initiativeForm.dueDate"
                  type="date"
                  class="form-input"
                  required
                />
              </div>
            </div>

            <div v-if="editingInitiative" class="form-row-2">
              <div>
                <label>Realisasi Saat Ini</label>
                <input
                  v-model.number="initiativeForm.achievedValue"
                  type="number"
                  class="form-input"
                  placeholder="Opsional (Diisi jika DONE)"
                />
              </div>
            </div>

            <div>
              <label>Kolom Kanban (Status)</label>
              <select v-model="initiativeForm.kanbanStatus" class="form-input">
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
                <option value="DROP">Drop</option>
              </select>
            </div>

            <!-- KpiSelector -->
            <KpiSelector v-model="initiativeForm.kpis" />
          </template>

          <!-- FORM CARD: TASK MASSAL -->
          <template v-else-if="cardType === 'TASK'">
            <label style="font-weight: 600; color: #0f172a"
              >Pilih Inisiatif Induk *</label
            >
            <select
              v-model="batchInitiativeId"
              class="form-input mb-3"
              style="margin-bottom: 14px"
            >
              <option value="">-- Pilih Inisiatif Induk --</option>
              <option
                v-for="ini in filteredInitiatives"
                :key="ini.id"
                :value="ini.id"
              >
                {{ ini.title }} ({{ ini.team?.name || "Tim" }})
              </option>
            </select>

            <!-- Batch Default Settings Card -->
            <div class="batch-defaults-card mb-4">
              <div class="batch-defaults-title">
                ⚡ Default Settings untuk Baris Task Baru
              </div>
              <div class="form-row-4">
                <div>
                  <label>Target Value Default</label>
                  <input
                    v-model.number="batchDefaults.targetValue"
                    type="number"
                    class="form-input"
                    placeholder="100"
                  />
                </div>
                <div>
                  <label>Satuan (Unit) Default</label>
                  <div style="display: flex; gap: 4px">
                    <select
                      v-model="batchDefaults._unitCategory"
                      class="form-input"
                      style="flex: 1; min-width: 70px"
                      @change="onBatchDefaultsUnitCategoryChange"
                    >
                      <option value="%">% (Persen)</option>
                      <option value="Rupiah">Rupiah (Rp)</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                    <input
                      v-if="batchDefaults._unitCategory === 'Lainnya'"
                      v-model="batchDefaults.unit"
                      class="form-input"
                      placeholder="Satuan..."
                      style="flex: 1.2"
                    />
                  </div>
                </div>
                <div>
                  <label>Bulan Sprint</label>
                  <input
                    v-model="batchDefaults.sprintMonth"
                    type="text"
                    class="form-input"
                    placeholder="Contoh: 2026-10 atau Nama Sprint"
                  />
                </div>
                <div>
                  <label>Assignee Default</label>
                  <select
                    v-model="batchDefaults.assignedTeamMemberId"
                    class="form-input"
                  >
                    <option value="">-- Inisiator / Induk --</option>
                    <option
                      v-for="member in availableTeamMembers"
                      :key="member.id"
                      :value="member.id"
                    >
                      {{ member.name }}
                    </option>
                  </select>
                </div>
              </div>
              <div class="mt-2 text-right">
                <button
                  type="button"
                  class="btn-text-action"
                  @click="applyDefaultsToAllRows"
                >
                  Terapkan Default ke Semua Baris
                </button>
              </div>
            </div>

            <!-- Task Rows Header & List -->
            <div class="task-rows-header">
              <label style="font-weight: 700; color: #334155; font-size: 14px">
                Daftar Baris Task ({{ taskRows.length }})
              </label>
              <button type="button" class="btn-add-row" @click="addTaskRow">
                + Tambah Baris Task
              </button>
            </div>

            <div class="task-rows-container">
              <div
                v-for="(row, idx) in taskRows"
                :key="idx"
                class="task-row-card"
              >
                <div class="task-row-num">{{ idx + 1 }}</div>
                <div class="task-row-fields">
                  <input
                    v-model="row.title"
                    class="form-input row-title"
                    placeholder="Judul Task (Contoh: Selesaikan unit test...)..."
                  />
                  <input
                    v-if="isRupiahUnit(row.unit)"
                    :value="formatRupiahNumber(row.targetValue)"
                    @input="onRowTargetRupiahInput($event, row)"
                    type="text"
                    class="form-input row-target"
                    placeholder="Target"
                  />
                  <input
                    v-else
                    v-model.number="row.targetValue"
                    type="number"
                    class="form-input row-target"
                    placeholder="Target"
                  />
                  <!-- <select
                    v-model="row.targetType"
                    class="form-input row-type"
                    style="width: 65px; flex-shrink: 0"
                    title="Tipe Target: ≥ (Minimal), ≤ (Maksimal), = (Tepat)"
                  >
                    <option value="AT_LEAST">≥</option>
                    <option value="AT_MOST">≤</option>
                    <option value="EXACT">=</option>
                  </select> -->
                  <div class="row-unit-group">
                    <select
                      v-model="row._unitCategory"
                      class="form-input row-unit-select"
                      @change="onRowUnitCategoryChange(row)"
                    >
                      <option value="%">%</option>
                      <option value="Rupiah">Rp</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                    <input
                      v-if="getRowUnitCategory(row) === 'Lainnya'"
                      v-model="row.unit"
                      class="form-input row-unit-custom"
                      placeholder="Satuan..."
                    />
                  </div>
                  <select
                    v-model="row.assignedTeamMemberId"
                    class="form-input row-assignee"
                  >
                    <option value="">-- Inisiator / Induk --</option>
                    <option
                      v-for="member in availableTeamMembers"
                      :key="member.id"
                      :value="member.id"
                    >
                      {{ member.name }}
                    </option>
                  </select>
                </div>
                <button
                  type="button"
                  class="btn-remove-row"
                  :disabled="taskRows.length <= 1"
                  @click="removeTaskRow(idx)"
                  title="Hapus baris"
                >
                  &times;
                </button>
              </div>
            </div>
          </template>

          <!-- FORM CARD: CROSS-DEPARTMENT TASK -->
          <template v-else-if="cardType === 'CROSS_DEPT'">
            <div
              class="cross-dept-form-banner"
              style="
                background: #fffbeb;
                border: 1px solid #fde68a;
                border-radius: 8px;
                padding: 10px 14px;
                margin-bottom: 14px;
                font-size: 12px;
                color: #92400e;
              "
            >
              <strong>Task Lintas Departemen:</strong> Penugasan kerja lintas
              divisi/departemen dengan alur lifecycle status terintegrasi (TODO
              &rarr; IN_PROGRESS &rarr; NEED_INFO &rarr; RESOLVED &rarr;
              CLOSED).
            </div>

            <label>Judul Task *</label>
            <input
              v-model="crossDeptForm.title"
              class="form-input"
              style="margin-bottom: 12px"
              placeholder="Contoh: Permintaan data leads B2B Q3..."
            />

            <label>Deskripsi Kebutuhan (Opsional)</label>
            <textarea
              v-model="crossDeptForm.description"
              rows="3"
              style="
                width: 100%;
                min-height: 80px;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                font-size: 0.85rem;
                outline: none;
                margin-bottom: 12px;
                resize: vertical;
                padding: 16px;
              "
              placeholder="Jelaskan detail kebutuhan dan spesifikasi output..."
            ></textarea>

            <div class="form-row-2" style="margin-bottom: 12px">
              <div>
                <label>Departemen Tujuan *</label>
                <select v-model="crossDeptForm.targetDept" class="form-input">
                  <option value="">-- Pilih Departemen Tujuan --</option>
                  <option
                    v-for="dept in allAvailableDepartments"
                    :key="dept.value"
                    :value="dept.value"
                  >
                    {{ dept.name }}
                  </option>
                </select>
              </div>
              <div>
                <label>PIC Assignee Tujuan (Opsional)</label>
                <select
                  v-model="crossDeptForm.assignedTeamMemberId"
                  class="form-input"
                >
                  <option value="">-- Delegasikan Nanti (Unassigned) --</option>
                  <option
                    v-for="u in targetDeptUsers"
                    :key="u.id"
                    :value="u.id"
                  >
                    {{ u.name }} ({{ u.role }})
                  </option>
                </select>
              </div>
            </div>

            <div class="form-row-2" style="margin-bottom: 12px">
              <div>
                <label>Tautkan ke Inisiatif Saya (Opsional)</label>
                <select v-model="crossDeptForm.initiativeId" class="form-input">
                  <option value="">-- Standalone (Tanpa Induk) --</option>
                  <option
                    v-for="ini in filteredInitiatives"
                    :key="ini.id"
                    :value="ini.id"
                  >
                    {{ ini.title }}
                  </option>
                </select>
              </div>
              <div>
                <label>Tautan / URL Dokumen (Opsional)</label>
                <input
                  v-model="crossDeptForm.link"
                  class="form-input"
                  placeholder="https://docs.google.com/..."
                />
              </div>
            </div>

            <div class="form-row-4" style="margin-bottom: 12px">
              <div>
                <label>Target Nilai</label>
                <input
                  v-model.number="crossDeptForm.targetValue"
                  type="number"
                  class="form-input"
                  placeholder="100"
                />
              </div>
              <div>
                <label>Satuan (Unit)</label>
                <input
                  v-model="crossDeptForm.unit"
                  class="form-input"
                  placeholder="Task, data, dll"
                />
              </div>
              <div>
                <label>Bulan Sprint</label>
                <input
                  v-model="crossDeptForm.sprintMonth"
                  type="month"
                  class="form-input"
                />
              </div>
              <div>
                <label>Tenggat Waktu</label>
                <input
                  v-model="crossDeptForm.dueDate"
                  type="date"
                  class="form-input"
                />
              </div>
            </div>
          </template>
        </div>

        <div class="modal-actions">
          <button class="secondary-btn" @click="showInitiativeModal = false">
            Batal
          </button>
          <button
            class="primary-btn"
            @click="saveCard"
            :disabled="
              saving ||
              (cardType === 'INISIATIF' && !initiativeForm.unit?.trim())
            "
          >
            {{ saving ? "Menyimpan..." : "Simpan Card" }}
          </button>
        </div>
      </div>
    </div>

    <!-- ─── MODAL: Add/Edit Task ─── -->
    <!-- ─── MODAL: Add Tasks Batch (Massal) ─── -->
    <div
      v-if="showTaskModal"
      class="modal-overlay"
      @click.self="showTaskModal = false"
    >
      <div class="modal-box modal-box-large">
        <div class="modal-header">
          <h3>Tambah Task Massal untuk Inisiatif</h3>
          <button class="modal-close-btn" @click="showTaskModal = false">
            &times;
          </button>
        </div>
        <div class="modal-body-scroll">
          <div class="mb-3">
            <label style="font-weight: 600; color: #0f172a; font-size: 13px"
              >Pilih Inisiatif Induk *</label
            >
            <select
              v-model="batchInitiativeId"
              class="form-input"
              style="
                font-weight: 600;
                background: var(--bg-page);
                margin-top: 4px;
              "
            >
              <option value="">-- Pilih Inisiatif Induk --</option>
              <option
                v-for="ini in filteredInitiatives"
                :key="ini.id"
                :value="ini.id"
              >
                {{ ini.title }} ({{ ini.team?.name || "Tim" }})
              </option>
            </select>
          </div>

          <!-- Batch Default Settings Card -->
          <div class="batch-defaults-card mb-4">
            <div class="batch-defaults-title">
              ⚡ Default Settings untuk Baris Task Baru
            </div>
            <div class="form-row-4">
              <div>
                <label>Target Value Default</label>
                <input
                  v-model.number="batchDefaults.targetValue"
                  type="number"
                  class="form-input"
                  placeholder="100"
                />
              </div>
              <div>
                <label>Satuan (Unit) Default</label>
                <div style="display: flex; gap: 4px">
                  <select
                    v-model="batchDefaults._unitCategory"
                    class="form-input"
                    style="flex: 1; min-width: 70px"
                    @change="onBatchDefaultsUnitCategoryChange"
                  >
                    <option value="%">% (Persen)</option>
                    <option value="Rupiah">Rupiah (Rp)</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                  <input
                    v-if="batchDefaults._unitCategory === 'Lainnya'"
                    v-model="batchDefaults.unit"
                    class="form-input"
                    placeholder="Satuan..."
                    style="flex: 1.2"
                  />
                </div>
              </div>
              <div>
                <label>Bulan Sprint</label>
                <input
                  v-model="batchDefaults.sprintMonth"
                  type="text"
                  class="form-input"
                  placeholder="Contoh: 2026-10 atau Nama Sprint"
                />
              </div>
              <div>
                <label>Assignee Default</label>
                <select
                  v-model="batchDefaults.assignedTeamMemberId"
                  class="form-input"
                >
                  <option value="">-- Inisiator / Induk --</option>
                  <option
                    v-for="member in availableTeamMembers"
                    :key="member.id"
                    :value="member.id"
                  >
                    {{ member.name }}
                  </option>
                </select>
              </div>
            </div>
            <div class="mt-2 text-right">
              <button
                type="button"
                class="btn-text-action"
                @click="applyDefaultsToAllRows"
              >
                Terapkan Default ke Semua Baris
              </button>
            </div>
          </div>

          <!-- Task Rows Header & List -->
          <div class="task-rows-header">
            <label style="font-weight: 700; color: #334155; font-size: 14px">
              Daftar Baris Task ({{ taskRows.length }})
            </label>
            <button type="button" class="btn-add-row" @click="addTaskRow">
              + Tambah Baris Task
            </button>
          </div>

          <div class="task-rows-container">
            <div
              v-for="(row, idx) in taskRows"
              :key="idx"
              class="task-row-card"
            >
              <div class="task-row-num">{{ idx + 1 }}</div>
              <div class="task-row-fields">
                <input
                  v-model="row.title"
                  class="form-input row-title"
                  placeholder="Judul Task (Contoh: Selesaikan unit test...)..."
                />
                <input
                  v-if="isRupiahUnit(row.unit)"
                  :value="formatRupiahNumber(row.targetValue)"
                  @input="onRowTargetRupiahInput($event, row)"
                  type="text"
                  class="form-input row-target"
                  placeholder="Target"
                />
                <input
                  v-else
                  v-model.number="row.targetValue"
                  type="number"
                  class="form-input row-target"
                  placeholder="Target"
                />
                <select
                  v-model="row.targetType"
                  class="form-input row-type"
                  style="width: 65px; flex-shrink: 0"
                  title="Tipe Target: ≥ (Minimal), ≤ (Maksimal), = (Tepat)"
                >
                  <option value="AT_LEAST">≥</option>
                  <option value="AT_MOST">≤</option>
                  <option value="EXACT">=</option>
                </select>
                <div class="row-unit-group">
                  <select
                    v-model="row._unitCategory"
                    class="form-input row-unit-select"
                    @change="onRowUnitCategoryChange(row)"
                  >
                    <option value="%">%</option>
                    <option value="Rupiah">Rp</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                  <input
                    v-if="getRowUnitCategory(row) === 'Lainnya'"
                    v-model="row.unit"
                    class="form-input row-unit-custom"
                    placeholder="Satuan..."
                  />
                </div>
                <select
                  v-model="row.assignedTeamMemberId"
                  class="form-input row-assignee"
                >
                  <option value="">-- Inisiator / Induk --</option>
                  <option
                    v-for="member in availableTeamMembers"
                    :key="member.id"
                    :value="member.id"
                  >
                    {{ member.name }}
                  </option>
                </select>
              </div>
              <button
                type="button"
                class="btn-remove-row"
                :disabled="taskRows.length <= 1"
                @click="removeTaskRow(idx)"
                title="Hapus baris"
              >
                &times;
              </button>
            </div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="secondary-btn" @click="showTaskModal = false">
            Batal
          </button>
          <button
            class="primary-btn"
            :disabled="saving || validTaskCount === 0"
            @click="saveTasksBatch"
          >
            {{ saving ? "Menyimpan..." : `Simpan (${validTaskCount} Task)` }}
          </button>
        </div>
      </div>
    </div>

    <!-- Bulk Upload Modal Component -->
    <BulkUploadModal
      v-if="showBulkModal"
      type="initiative"
      @close="showBulkModal = false"
      @done="fetchInitiatives"
    />

    <!-- Cross-Dept Comment & Lifecycle Modal -->
    <CrossDeptCommentModal
      :task-id="activeCrossDeptTaskId"
      :is-open="showCrossDeptModal"
      @close="showCrossDeptModal = false"
      @task-updated="fetchInitiatives"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "~/stores/auth";
import { useAssignment } from "~/composables/useAssignment";
import BulkUploadModal from "~/components/BulkUploadModal.vue";
import CrossDeptCommentModal from "~/components/CrossDeptCommentModal.vue";
import InitiativesList from "~/components/InitiativesList.vue";
import InitiativesGantt from "~/components/InitiativesGantt.vue";
import { isRupiahUnit, detectUnitCategory } from "~/utils/formatters";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const config = useRuntimeConfig();
const API = config.public.apiBase;
const { fetchAvailableLeaders, fetchAvailableTeamMembers } = useAssignment();
const { confirm: confirmDialog } = useConfirm();

// ─── View Mode (synced with query param ?view=kanban|list|gantt) ───
type ViewMode = "kanban" | "list" | "gantt";
const VALID_VIEWS: ViewMode[] = ["kanban", "list", "gantt"];

const activeView = computed<ViewMode>({
  get() {
    const v = route.query.view as string;
    return VALID_VIEWS.includes(v as ViewMode) ? (v as ViewMode) : "kanban";
  },
  set(val: ViewMode) {
    router.replace({ query: { ...route.query, view: val } });
  },
});

const availableLeaders = ref<any[]>([]);
const availableTeamMembers = ref<any[]>([]);

const getHeaders = () => {
  const token =
    auth.token ||
    (typeof localStorage !== "undefined"
      ? localStorage.getItem("auth_token") || localStorage.getItem("token")
      : "");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

// ─── Roles & Permissions ───
const isAdmin = computed(
  () => auth.user?.role === "ADMIN" || auth.user?.originalRole === "ADMIN",
);
const isCLevel = computed(() => auth.user?.role === "C_LEVEL");
const isManager = computed(() => auth.user?.role === "MANAGER");
const isLeader = computed(() => auth.user?.role === "LEADER");
const isTeam = computed(() => auth.user?.role === "TEAM");

const canMoveCards = computed(() => false); // Kanban murni monitoring: kartu tidak dapat digeser dan tidak dapat diedit di Kanban
const canCreateInitiative = computed(() => true); // All roles can create initiative

function canManageInitiative(ini: any) {
  return true;
}

const userRoleClass = computed(() => {
  const r = (auth.user?.role || "").toLowerCase();
  return `scope-${r}`;
});

const roleIcon = computed(() => {
  if (isAdmin.value) return "";
  if (isCLevel.value) return "";
  if (isManager.value) return "";
  if (isLeader.value) return "";
  return "";
});

const scopeDescription = computed(() => {
  if (isAdmin.value || isCLevel.value) {
    return "Menampilkan seluruh inisiatif di semua departemen perusahaan (Company-wide).";
  }
  if (isManager.value) {
    return "Menampilkan seluruh inisiatif Leader (P) dan Anggota Tim (T) di departemen Anda.";
  }
  if (isLeader.value) {
    return "Menampilkan inisiatif Anda (P) dan seluruh anggota tim (T) di bawah pimpinan Anda.";
  }
  return "Menampilkan seluruh inisiatif dalam departemen Anda.";
});

// ─── State ───
const initiatives = ref<any[]>([]);
const allKrs = ref<any[]>([]);
const allTeams = ref<any[]>([]);
const allUsers = ref<any[]>([]);
const allDepartments = ref<any[]>([]);

const searchQuery = ref("");
const selectedManagerId = ref("");
const selectedTeamId = ref("");
const selectedOwnerId = ref("");
const selectedLeaderFilterId = ref("");
const selectedKrId = ref("");
const errorMessage = ref("");
const successMessage = ref("");
const saving = ref(false);

const showBulkModal = ref(false);

// Drag & drop state
const draggedItem = ref<any>(null);
const dragOverColumn = ref<string | null>(null);

// Modal state
const showInitiativeModal = ref(false);
const editingInitiative = ref<any>(null);
const initiativeForm = ref({
  title: "",
  description: "",
  keyResultId: "",
  teamId: "",
  ownerId: "",
  ownerIds: [] as string[],
  assignedLeaderId: "",
  targetValue: 100,
  targetType: "AT_LEAST",
  achievedValue: null as number | null,
  unit: "%",
  kanbanStatus: "TODO",
  weight: 1.0,
  startDate: "",
  dueDate: "",
  finishDate: "",
  sprintMonth: "",
  sprintId: "",
  kpis: [],
});

const teamSearch = ref("");
const userSearch = ref("");

// ─── Manager & Department Hierarchy Logic ───
const availableManagers = computed(() => {
  const managerMap = new Map<string, any>();
  for (const u of allUsers.value) {
    if (u.role === "MANAGER") {
      managerMap.set(u.id, {
        id: u.id,
        name: u.name,
        department: u.department,
      });
    }
  }
  for (const d of allDepartments.value) {
    if (d.managerId && d.manager) {
      if (!managerMap.has(d.managerId)) {
        managerMap.set(d.managerId, {
          id: d.managerId,
          name: d.manager.name,
          department: d.value,
        });
      }
    }
  }
  return Array.from(managerMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
});

const activeManagerId = computed(() => {
  if (isManager.value && auth.user?.id) {
    return auth.user.id;
  }
  return selectedManagerId.value || "";
});

const managedDepartmentValues = computed(() => {
  if (!activeManagerId.value) return [];
  const mgrId = activeManagerId.value;
  const deptSet = new Set<string>();

  for (const d of allDepartments.value) {
    if (d.managerId === mgrId && d.value) {
      deptSet.add(d.value.toUpperCase());
    }
  }

  const mgrUser = allUsers.value.find((u) => u.id === mgrId);
  if (mgrUser?.department && mgrUser.department.toUpperCase() !== "STRATEGIC") {
    deptSet.add(mgrUser.department.toUpperCase());
  }
  if (auth.user?.id === mgrId && (auth.user as any)?.department) {
    const dept = (auth.user as any).department;
    if (dept.toUpperCase() !== "STRATEGIC") deptSet.add(dept.toUpperCase());
  }

  return Array.from(deptSet);
});

const availableTeams = computed(() => {
  if (managedDepartmentValues.value.length > 0) {
    const depts = managedDepartmentValues.value;
    const mgrId = activeManagerId.value;
    return allTeams.value.filter(
      (t: any) =>
        (t.department && depts.includes(t.department.toUpperCase())) ||
        t.managerId === mgrId,
    );
  }
  if (isLeader.value) {
    const userTeamId = auth.user?.teamId;
    const userDept = (auth.user as any)?.department;
    return allTeams.value.filter(
      (t: any) =>
        t.leaderId === auth.user?.id ||
        (userTeamId && t.id === userTeamId) ||
        (userDept && t.department === userDept),
    );
  }
  return allTeams.value;
});

// Fetch team members reactively for LEADER when team is selected
const teamMembers = ref<any[]>([]);

watch(
  () => initiativeForm.value.teamId,
  async (newTeamId) => {
    if (isLeader.value && newTeamId) {
      try {
        const res = await fetch(`${API}/users/teams/${newTeamId}/members`, {
          headers: getHeaders(),
        });
        if (res.ok) {
          teamMembers.value = await res.json();
        }
      } catch (err) {
        teamMembers.value = [];
      }
    }
  },
);

// Subordinates list based on active Manager or role
const availableOwners = computed(() => {
  if (isTeam.value) {
    return auth.user ? [auth.user] : [];
  }
  if (isLeader.value) {
    return teamMembers.value.length > 0
      ? teamMembers.value
      : allUsers.value.filter(
          (u: any) =>
            u.teamId === auth.user?.teamId ||
            (u.department &&
              (auth.user as any)?.department &&
              u.department === (auth.user as any)?.department) ||
            u.id === auth.user?.id,
        );
  }
  if (managedDepartmentValues.value.length > 0) {
    const depts = managedDepartmentValues.value;
    const mgrId = activeManagerId.value;
    return allUsers.value.filter(
      (u: any) =>
        (u.department && depts.includes(u.department.toUpperCase())) ||
        u.id === mgrId,
    );
  }
  if (isManager.value) {
    const dept = (auth.user as any)?.department;
    if (!dept) return allUsers.value;
    return allUsers.value.filter(
      (u: any) => u.department === dept || u.id === auth.user?.id,
    );
  }
  return allUsers.value; // Admin & C-Level without manager filter
});

// Opsi dropdown "Parent Key Result" di modal buat/edit Inisiatif (dengan pencarian)
const krFormOptions = computed(() =>
  availableKrs.value.map((kr: any) => ({
    value: kr.id,
    label: `${kr.objective?.title ? `[${kr.objective.title}] ` : ""}${kr.title}`,
  })),
);

// Available Key Results based on active Manager or role
const availableKrs = computed(() => {
  if (managedDepartmentValues.value.length > 0) {
    const depts = managedDepartmentValues.value;
    const mgrId = activeManagerId.value;
    return allKrs.value.filter((kr: any) => {
      const matchDept = kr.departments?.some((d: any) =>
        depts.includes((d.department || "").toUpperCase()),
      );
      const matchAssign = kr.assignments?.some((a: any) => a.userId === mgrId);
      return matchDept || matchAssign;
    });
  }
  if (isLeader.value) {
    const userDept = (auth.user as any)?.department;
    return allKrs.value.filter((kr: any) => {
      const matchDept =
        userDept && kr.departments?.some((d: any) => d.department === userDept);
      const matchAssign = kr.assignments?.some(
        (a: any) => a.userId === auth.user?.id,
      );
      return matchDept || matchAssign;
    });
  }
  return allKrs.value;
});

// Sync URL query with selectedManagerId
watch(
  () => route.query,
  (query) => {
    if (query.managerId) {
      selectedManagerId.value = query.managerId as string;
    } else if (query.manager) {
      const qName = (query.manager as string).toLowerCase();
      const match = availableManagers.value.find((m) =>
        m.name.toLowerCase().includes(qName),
      );
      if (match) selectedManagerId.value = match.id;
    }
  },
  { immediate: true },
);

// When selectedManagerId changes, update URL and reset invalid dependent filters
watch(selectedManagerId, (newVal) => {
  const query = { ...route.query };
  if (newVal) {
    query.managerId = newVal;
    delete query.manager;
  } else {
    delete query.managerId;
    delete query.manager;
  }
  router.replace({ query });

  if (
    selectedTeamId.value &&
    !availableTeams.value.some((t: any) => t.id === selectedTeamId.value)
  ) {
    selectedTeamId.value = "";
  }
  if (
    selectedOwnerId.value &&
    !availableOwners.value.some((u: any) => u.id === selectedOwnerId.value)
  ) {
    selectedOwnerId.value = "";
  }
  if (
    selectedKrId.value &&
    !availableKrs.value.some((kr: any) => kr.id === selectedKrId.value)
  ) {
    selectedKrId.value = "";
  }
});

const filteredTeams = computed(() => {
  if (!teamSearch.value.trim()) return availableTeams.value;
  const q = teamSearch.value.toLowerCase();
  return availableTeams.value.filter(
    (t: any) => t.name && t.name.toLowerCase().includes(q),
  );
});

const filteredUsers = computed(() => {
  if (isTeam.value && auth.user) {
    return [auth.user];
  }
  if (isLeader.value) {
    const base =
      teamMembers.value.length > 0 ? teamMembers.value : availableOwners.value;
    if (!userSearch.value.trim()) return base;
    const q = userSearch.value.toLowerCase();
    return base.filter((u: any) => u.name && u.name.toLowerCase().includes(q));
  }
  const baseUsers = availableOwners.value;
  if (!userSearch.value.trim()) return baseUsers;
  const q = userSearch.value.toLowerCase();
  return baseUsers.filter(
    (u: any) => u.name && u.name.toLowerCase().includes(q),
  );
});

// Bobot (%) inisiatif per pegawai per sprint — total seluruh card milik satu
// pegawai pada satu sprint tidak boleh melebihi 100%.
function computeUsedWeight(
  ownerId: string,
  sprintMonth: string,
  excludeId?: string,
) {
  return initiatives.value
    .filter(
      (i: any) =>
        i.ownerId === ownerId &&
        i.sprintMonth === sprintMonth &&
        i.kanbanStatus !== "DROP" &&
        i.id !== excludeId,
    )
    .reduce((sum: number, i: any) => sum + (i.weight || 0), 0);
}

const weightBudgetInfo = computed(() => {
  const { ownerId, sprintMonth } = initiativeForm.value;
  if (!ownerId || !sprintMonth) return null;
  const used = computeUsedWeight(
    ownerId,
    sprintMonth,
    editingInitiative.value?.id,
  );
  return { used, remaining: Math.max(0, 100 - used) };
});

watch(
  [() => initiativeForm.value.ownerId, () => initiativeForm.value.sprintMonth],
  () => {
    if (editingInitiative.value) return; // jangan timpa bobot saat mode edit
    const { ownerId, sprintMonth } = initiativeForm.value;
    if (ownerId && sprintMonth) {
      const remaining = Math.max(
        0,
        100 - computeUsedWeight(ownerId, sprintMonth),
      );
      initiativeForm.value.weight = Math.round(remaining * 10) / 10;
    }
  },
);

// Task modal state & card type
const cardType = ref<"INISIATIF" | "TASK" | "CROSS_DEPT">("INISIATIF");
const showTaskModal = ref(false);
const selectedInitiativeForTask = ref<any>(null);

// Cross Department Task State & Modal
const showCrossDeptModal = ref(false);
const activeCrossDeptTaskId = ref("");

function openCrossDeptModal(target: any) {
  if (!target) return;
  let rawId = "";
  if (typeof target === "string") {
    rawId = target;
  } else if (typeof target === "object") {
    rawId = target.taskId || target.id || "";
  }
  const cleanId = String(rawId)
    .replace(/^task-/, "")
    .trim();
  if (!cleanId) return;

  activeCrossDeptTaskId.value = cleanId;
  showCrossDeptModal.value = true;
}

function openCrossDeptCreateModal() {
  editingInitiative.value = null;
  cardType.value = "CROSS_DEPT";
  showInitiativeModal.value = true;
}

const crossDeptForm = ref({
  title: "",
  description: "",
  targetDept: "",
  assignedTeamMemberId: "",
  initiativeId: "",
  link: "",
  targetValue: 100,
  unit: "Task",
  sprintMonth: new Date().toISOString().slice(0, 7),
  dueDate: "",
});

const allAvailableDepartments = ref<any[]>([]);

const targetDeptUsers = computed(() => {
  if (!crossDeptForm.value.targetDept) return allUsers.value;
  return allUsers.value.filter(
    (u: any) => u.department === crossDeptForm.value.targetDept,
  );
});
const batchInitiativeId = ref("");
const batchDefaults = ref({
  targetValue: 100,
  targetType: "AT_LEAST",
  unit: "%",
  _unitCategory: "%",
  sprintMonth: "",
  assignedTeamMemberId: "",
});
const taskRows = ref<any[]>([
  {
    title: "",
    targetValue: 100,
    targetType: "AT_LEAST",
    unit: "%",
    _unitCategory: "%",
    assignedTeamMemberId: "",
    sprintMonth: "",
  },
]);
const taskForm = ref<any>({
  initiativeId: "",
  title: "",
  targetValue: 0,
  targetType: "AT_LEAST",
  unit: "",
  assignedTeamMemberId: "",
  sprintMonth: "",
  startDate: "",
  finishDate: "",
  kpis: [],
});
const validTaskCount = computed(
  () =>
    taskRows.value.filter((r) => r.title && r.title.trim().length > 0).length,
);

// Sprint Month filter & helper functions
const selectedSprintMonth = ref("");
const availableSprints = ref<any[]>([]);
const activeSprint = ref<any>(null);

async function fetchSprints() {
  try {
    const res = await fetch(`${API}/sprints`, { headers: getHeaders() });
    if (res.ok) {
      const data = await res.json();
      availableSprints.value = data.sprints || [];
      activeSprint.value = data.activeSprint || null;
    }
  } catch (err) {
    console.error("Error fetching sprints:", err);
  }
}

function onInitiativeSprintChange() {
  if (!initiativeForm.value.sprintId) return;
  const found = availableSprints.value.find(
    (s: any) => s.id === initiativeForm.value.sprintId,
  );
  if (found) {
    initiativeForm.value.sprintMonth = found.name;
    if (found.startDate) {
      initiativeForm.value.startDate = new Date(found.startDate)
        .toISOString()
        .substring(0, 10);
    }
    if (found.endDate) {
      initiativeForm.value.dueDate = new Date(found.endDate)
        .toISOString()
        .substring(0, 10);
    }
  }
}

const availableSprintMonths = computed(() => {
  const months = new Set<string>();
  for (const s of availableSprints.value) {
    if (s.name) months.add(s.name);
  }
  for (const ini of initiatives.value) {
    if (ini.sprint?.name) months.add(ini.sprint.name);
    if (ini.sprintMonth) months.add(ini.sprintMonth);
  }
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  months.add(currentMonth);
  return Array.from(months);
});

function formatDateShort(dateStr: string | null | undefined) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatSprintLabel(sprint: string | null | undefined) {
  if (!sprint) return "";
  if (/^\d{4}-\d{2}$/.test(sprint)) {
    const [year, month] = sprint.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    return date.toLocaleDateString("id-ID", {
      month: "short",
      year: "numeric",
    });
  }
  return sprint;
}

function isOverdue(ini: any) {
  if (
    !ini.dueDate ||
    ini.kanbanStatus === "DONE" ||
    ini.kanbanStatus === "DROP"
  )
    return false;
  const due = new Date(ini.dueDate);
  const now = new Date();
  return due < now;
}

function calculateAchievedPercent(ini: any) {
  const achieved =
    ini.achievedValue !== null && ini.achievedValue !== undefined
      ? ini.achievedValue
      : ini.currentValue;
  return calculateProgressPercent(achieved, ini.targetValue, ini.targetType);
}

// ─── Filtered Lists per Kanban Column ───
const filteredInitiatives = computed(() => {
  return initiatives.value.filter((ini: any) => {
    // Search query
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim();
      const matchTitle = ini.title && ini.title.toLowerCase().includes(q);
      const matchDesc =
        ini.description && ini.description.toLowerCase().includes(q);
      const matchKr =
        ini.keyResult?.title && ini.keyResult.title.toLowerCase().includes(q);
      const matchTeam =
        ini.team?.name && ini.team.name.toLowerCase().includes(q);
      const matchOwner =
        ini.owner?.name && ini.owner.name.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchKr && !matchTeam && !matchOwner)
        return false;
    }

    // Manager Hierarchy Filter (if active manager / manager filter selected)
    if (managedDepartmentValues.value.length > 0) {
      const depts = managedDepartmentValues.value;
      const mgrId = activeManagerId.value;
      const matchTeamDept =
        ini.team?.department &&
        depts.includes(ini.team.department.toUpperCase());
      const matchOwnerDept =
        ini.owner?.department &&
        depts.includes(ini.owner.department.toUpperCase());
      const matchOwner =
        ini.ownerId === mgrId || ini.assignedLeaderId === mgrId;
      const matchKrDept = ini.keyResult?.departments?.some((d: any) =>
        depts.includes((d.department || "").toUpperCase()),
      );
      if (!matchTeamDept && !matchOwnerDept && !matchOwner && !matchKrDept)
        return false;
    }

    // Team Filter
    if (selectedTeamId.value && ini.teamId !== selectedTeamId.value)
      return false;

    // Owner (PIC) or Task Assignee Filter
    if (selectedOwnerId.value) {
      const isOwner = ini.ownerId === selectedOwnerId.value;
      const isTaskAssignee = ini.tasks?.some(
        (t: any) =>
          t.assignedTeamMemberId === selectedOwnerId.value ||
          t.assignments?.some((a: any) => a.userId === selectedOwnerId.value),
      );
      if (!isOwner && !isTaskAssignee) return false;
    }

    // KR Filter
    if (selectedKrId.value && ini.keyResultId !== selectedKrId.value)
      return false;

    // Sprint / Month Filter
    if (
      selectedSprintMonth.value &&
      ini.sprintMonth !== selectedSprintMonth.value &&
      ini.sprint?.name !== selectedSprintMonth.value &&
      ini.sprintId !== selectedSprintMonth.value
    )
      return false;

    return true;
  });
});

const todoList = computed(() => {
  return filteredInitiatives.value.filter(
    (i: any) =>
      !i.kanbanStatus ||
      i.kanbanStatus === "TODO" ||
      i.kanbanStatus === "NEED_INFO",
  );
});

const inProgressList = computed(() => {
  return filteredInitiatives.value.filter(
    (i: any) =>
      i.kanbanStatus === "IN_PROGRESS" || i.kanbanStatus === "RESOLVED",
  );
});

const doneList = computed(() => {
  return filteredInitiatives.value.filter(
    (i: any) => i.kanbanStatus === "DONE" || i.kanbanStatus === "CLOSED",
  );
});

const dropList = computed(() => {
  return filteredInitiatives.value.filter(
    (i: any) => i.kanbanStatus === "DROP",
  );
});

function getCompletedTasksCount(ini: any) {
  if (!ini.tasks) return 0;
  return ini.tasks.filter((k: any) => k.currentValue >= k.targetValue).length;
}

const expandedTaskIniIds = ref<string[]>([]);

function toggleTasksExpand(iniId: string) {
  const idx = expandedTaskIniIds.value.indexOf(iniId);
  if (idx === -1) {
    expandedTaskIniIds.value.push(iniId);
  } else {
    expandedTaskIniIds.value.splice(idx, 1);
  }
}

function getTaskAssigneeName(task: any): string {
  if (task.assignedTeamMember?.name) return task.assignedTeamMember.name;
  if (task.assignments && task.assignments.length > 0) {
    return task.assignments
      .map((a: any) => a.user?.name)
      .filter(Boolean)
      .join(", ");
  }
  return "Belum di-assign";
}

function getStatusClass(status?: string | null) {
  if (status === "ON_TRACK") return "bg-green";
  if (status === "AT_RISK") return "bg-yellow";
  if (status === "OFF_TRACK") return "bg-red";
  return "bg-gray";
}

function getTaskStatusClass(status: string) {
  return getStatusClass(status);
}

// ─── Drag & Drop Handlers ───
function handleDragStart(item: any) {
  draggedItem.value = item;
}

async function handleDrop(targetColumn: string) {
  dragOverColumn.value = null;
  if (!draggedItem.value) return;
  if (draggedItem.value.kanbanStatus === targetColumn) return;

  await moveCard(draggedItem.value.id, targetColumn);
  draggedItem.value = null;
}

// ─── API Operations ───
async function fetchInitiatives() {
  try {
    const res = await fetch(`${API}/initiatives`, { headers: getHeaders() });
    if (res.ok) {
      initiatives.value = await res.json();
    }
  } catch (err: any) {
    errorMessage.value = "Gagal memuat data inisiatif";
  }
}

async function fetchAllKrs() {
  try {
    const res = await fetch(`${API}/key-results/dropdown`, {
      headers: getHeaders(),
    });
    if (res.ok) {
      allKrs.value = await res.json();
    }
  } catch (err) {}
}

// Member 100% Achievement State & Helper
const memberProgressList = ref<any[]>([]);
const selectedAchDepartment = ref("");
const selectedAchSort = ref("highest"); // 'highest', 'lowest', 'name_asc'

const availableAchDepartments = computed(() => {
  const depts = new Set<string>();
  for (const m of memberProgressList.value) {
    if (m.department) depts.add(m.department);
  }
  return Array.from(depts).sort();
});

const displayedMemberProgressList = computed(() => {
  let list = [...memberProgressList.value];

  // Filter Departemen
  if (selectedAchDepartment.value) {
    list = list.filter(
      (m: any) => m.department === selectedAchDepartment.value,
    );
  }

  // Sort Pengurutan
  if (selectedAchSort.value === "highest") {
    list.sort((a, b) => b.achievementPct - a.achievementPct);
  } else if (selectedAchSort.value === "lowest") {
    list.sort((a, b) => a.achievementPct - b.achievementPct);
  } else if (selectedAchSort.value === "name_asc") {
    list.sort((a, b) => (a.userName || "").localeCompare(b.userName || ""));
  }

  return list;
});

const memberProgressMap = computed(() => {
  const map: Record<string, any> = {};
  for (const m of memberProgressList.value) {
    map[m.userId] = m;
  }
  return map;
});

function getMemberAchievement(userId: string) {
  if (!userId) return null;
  // TEAM role: ONLY sees their own percentage!
  if (isTeam.value && userId !== auth.user?.id) {
    return null;
  }
  return memberProgressMap.value[userId] || null;
}

function getAchColorClass(pct: number) {
  if (pct >= 80) return "ach-high";
  if (pct >= 50) return "ach-mid";
  return "ach-low";
}

async function fetchMemberProgress() {
  try {
    const res = await fetch(`${API}/initiatives/member-progress`, {
      headers: getHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      memberProgressList.value = data.members || [];
    }
  } catch (err) {
    console.error("Fetch member progress error:", err);
  }
}

async function moveCard(id: string, newStatus: string) {
  try {
    const item = initiatives.value.find((i: any) => i.id === id);
    let achievedValueToSubmit: number | undefined = undefined;

    if (newStatus === "DONE" && item) {
      const input = prompt(
        `Inisiatif "${item.title}" akan ditandai DONE.\nMasukkan Nilai Capaian Riil Selesai (Target: ${formatTargetValue(item.targetValue, item.unit)}):`,
        item.achievedValue !== null && item.achievedValue !== undefined
          ? String(item.achievedValue)
          : String(item.currentValue || item.targetValue),
      );
      if (input !== null && input.trim() !== "") {
        const val = parseFloat(input);
        if (!isNaN(val)) achievedValueToSubmit = val;
      }
    }

    if (item) {
      item.kanbanStatus = newStatus;
      if (achievedValueToSubmit !== undefined)
        item.achievedValue = achievedValueToSubmit;
    }

    const res = await fetch(`${API}/initiatives/${id}/kanban-status`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify({
        kanbanStatus: newStatus,
        ...(achievedValueToSubmit !== undefined && {
          achievedValue: achievedValueToSubmit,
        }),
      }),
    });

    if (!res.ok) {
      await fetchInitiatives(); // revert on error
      errorMessage.value = "Gagal memindahkan inisiatif";
    } else {
      await fetchInitiatives();
    }
  } catch (err: any) {
    await fetchInitiatives();
    errorMessage.value = err.message;
  }
}

function openAddInitiativeModal() {
  editingInitiative.value = null;
  cardType.value = "INISIATIF";
  teamSearch.value = "";
  userSearch.value = "";
  const now = new Date();
  const defaultSprint = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const defaultSprintId = activeSprint.value?.id || "";
  const defaultSprintMonth = activeSprint.value?.name || defaultSprint;
  const initOwnerId = isTeam.value ? auth.user?.id || "" : auth.user?.id || "";
  initiativeForm.value = {
    sprintId: defaultSprintId,
    title: "",
    description: "",
    keyResultId: selectedKrId.value || "",
    teamId: isTeam.value
      ? auth.user?.teamId || availableTeams.value[0]?.id || ""
      : selectedTeamId.value || availableTeams.value[0]?.id || "",
    ownerId: initOwnerId,
    ownerIds: (initOwnerId ? [initOwnerId] : []) as string[],
    assignedLeaderId: "",
    targetValue: 100,
    targetType: "AT_LEAST",
    achievedValue: null,
    unit: "%",
    kanbanStatus: "TODO",
    weight: 1.0,
    startDate: activeSprint.value?.startDate
      ? new Date(activeSprint.value.startDate).toISOString().substring(0, 10)
      : "",
    dueDate: activeSprint.value?.endDate
      ? new Date(activeSprint.value.endDate).toISOString().substring(0, 10)
      : "",
    finishDate: "",
    sprintMonth: defaultSprintMonth,
    kpis: [],
  };
  const firstIni = filteredInitiatives.value[0] || null;
  batchInitiativeId.value = firstIni?.id || "";
  batchDefaults.value = {
    targetValue: 100,
    unit: "%",
    sprintMonth: defaultSprintMonth,
    sprintId: defaultSprintId,
    assignedTeamMemberId: auth.user?.id || "",
  };
  taskRows.value = [
    {
      title: "",
      targetValue: 100,
      unit: "%",
      assignedTeamMemberId: auth.user?.id || "",
      sprintMonth: defaultSprintMonth,
      sprintId: defaultSprintId,
    },
  ];
  taskForm.value = {
    initiativeId: firstIni?.id || "",
    title: "",
    targetValue: 100,
    unit: "%",
    assignedTeamMemberId: auth.user?.id || "",
    sprintId: defaultSprintId,
    sprintMonth: defaultSprintMonth,
    startDate: "",
    finishDate: "",
    kpis: [],
  };
  errorMessage.value = "";
  showInitiativeModal.value = true;
}

function openEditInitiativeModal(ini: any) {
  editingInitiative.value = ini;
  cardType.value = "INISIATIF";
  teamSearch.value = "";
  userSearch.value = "";
  initiativeForm.value = {
    sprintId: ini.sprintId || ini.sprint?.id || "",
    title: ini.title || "",
    description: ini.description || "",
    keyResultId: ini.keyResultId || "",
    teamId: ini.teamId || "",
    ownerId: ini.ownerId || "",
    ownerIds: ini.ownerId ? [ini.ownerId] : [],
    assignedLeaderId: ini.assignedLeaderId || "",
    targetValue:
      ini.targetValue !== undefined && ini.targetValue !== null
        ? ini.targetValue
        : 100,
    targetType: ini.targetType || "AT_LEAST",
    achievedValue:
      ini.achievedValue !== undefined && ini.achievedValue !== null
        ? ini.achievedValue
        : null,
    unit: ini.unit || "%",
    kanbanStatus: ini.kanbanStatus || "TODO",
    weight: ini.weight !== undefined ? ini.weight : 1.0,
    startDate: ini.startDate
      ? new Date(ini.startDate).toISOString().substring(0, 10)
      : "",
    dueDate: ini.dueDate
      ? new Date(ini.dueDate).toISOString().substring(0, 10)
      : "",
    finishDate: ini.finishDate
      ? new Date(ini.finishDate).toISOString().substring(0, 10)
      : "",
    sprintMonth: ini.sprintMonth || ini.sprint?.name || "",
    kpis: ini.kpis
      ? ini.kpis.map((ik: any) => ({
          kpiId: ik.kpiId,
          targetValue: ik.targetValue,
          currentValue: ik.currentValue,
          kpi: ik.kpi,
        }))
      : [],
  };
  errorMessage.value = "";
  showInitiativeModal.value = true;
}

async function saveInitiative() {
  if (!initiativeForm.value.title.trim()) {
    errorMessage.value = "Judul inisiatif wajib diisi";
    return;
  }

  if (!initiativeForm.value.unit || !initiativeForm.value.unit.trim()) {
    errorMessage.value = "Satuan (Unit) wajib diisi";
    return;
  }

  if (!initiativeForm.value.startDate) {
    errorMessage.value = "Tanggal Mulai wajib diisi";
    return;
  }

  if (!initiativeForm.value.dueDate) {
    errorMessage.value = "Target Tenggat Waktu (Due Date) wajib diisi";
    return;
  }

  if (isTeam.value) {
    initiativeForm.value.ownerId = auth.user?.id || "";
    if (!initiativeForm.value.teamId && auth.user?.teamId) {
      initiativeForm.value.teamId = auth.user.teamId;
    }
  }

  if (
    initiativeForm.value.ownerIds &&
    initiativeForm.value.ownerIds.length > 0
  ) {
    initiativeForm.value.ownerId = initiativeForm.value.ownerIds[0];
  } else if (initiativeForm.value.ownerId) {
    initiativeForm.value.ownerIds = [initiativeForm.value.ownerId];
  }

  if (!initiativeForm.value.teamId && availableTeams.value.length > 0) {
    initiativeForm.value.teamId = availableTeams.value[0].id;
  }

  saving.value = true;
  try {
    const isEdit = !!editingInitiative.value;
    const url = isEdit
      ? `${API}/initiatives/${editingInitiative.value.id}`
      : `${API}/initiatives`;
    const method = isEdit ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: getHeaders(),
      body: JSON.stringify(initiativeForm.value),
    });

    if (res.ok) {
      showInitiativeModal.value = false;
      successMessage.value = isEdit
        ? "Inisiatif berhasil diperbarui"
        : "Inisiatif baru berhasil dibuat";
      setTimeout(() => (successMessage.value = ""), 3000);
      await fetchInitiatives();
    } else {
      const err = await res
        .json()
        .catch(() => ({ message: "Gagal menyimpan inisiatif" }));
      errorMessage.value = err.message || "Gagal menyimpan inisiatif";
      alert(errorMessage.value);
    }
  } catch (err: any) {
    errorMessage.value = err.message || "Terjadi kesalahan jaringan";
    alert(errorMessage.value);
  } finally {
    saving.value = false;
  }
}

async function saveCard() {
  errorMessage.value = "";
  if (cardType.value === "INISIATIF") {
    await saveInitiative();
  } else if (cardType.value === "CROSS_DEPT") {
    if (!crossDeptForm.value.title.trim()) {
      errorMessage.value = "Judul Task Lintas Departemen wajib diisi";
      alert(errorMessage.value);
      return;
    }
    if (!crossDeptForm.value.targetDept) {
      errorMessage.value = "Departemen Tujuan wajib dipilih";
      alert(errorMessage.value);
      return;
    }
    saving.value = true;
    try {
      const res = await fetch(`${API}/tasks/cross-dept`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          title: crossDeptForm.value.title.trim(),
          description: crossDeptForm.value.description.trim() || undefined,
          targetDept: crossDeptForm.value.targetDept,
          assignedTeamMemberId:
            crossDeptForm.value.assignedTeamMemberId || undefined,
          initiativeId: crossDeptForm.value.initiativeId || undefined,
          link: crossDeptForm.value.link.trim() || undefined,
          targetValue: crossDeptForm.value.targetValue || undefined,
          unit: crossDeptForm.value.unit || undefined,
          sprintMonth: crossDeptForm.value.sprintMonth || undefined,
          dueDate: crossDeptForm.value.dueDate || undefined,
        }),
      });
      if (res.ok) {
        showInitiativeModal.value = false;
        successMessage.value = "Task Lintas Departemen berhasil dibuat!";
        setTimeout(() => (successMessage.value = ""), 3000);
        crossDeptForm.value = {
          title: "",
          description: "",
          targetDept: "",
          assignedTeamMemberId: "",
          initiativeId: "",
          link: "",
          targetValue: 100,
          unit: "Task",
          sprintMonth: new Date().toISOString().slice(0, 7),
          dueDate: "",
        };
        await fetchInitiatives();
      } else {
        const err = await res
          .json()
          .catch(() => ({ message: "Gagal membuat Task Lintas Departemen" }));
        errorMessage.value =
          err.message || "Gagal membuat Task Lintas Departemen";
        alert(errorMessage.value);
      }
    } catch (err: any) {
      errorMessage.value = err.message || "Terjadi kesalahan jaringan";
      alert(errorMessage.value);
    } finally {
      saving.value = false;
    }
  } else {
    if (!batchInitiativeId.value) {
      errorMessage.value = "Silakan pilih Inisiatif induk untuk Task ini";
      alert(errorMessage.value);
      return;
    }
    const validTasks = taskRows.value.filter(
      (r) => r.title && r.title.trim().length > 0,
    );

    if (validTasks.length === 0) {
      errorMessage.value = "Setidaknya 1 baris Judul Task wajib diisi";
      alert(errorMessage.value);
      return;
    }
    saving.value = true;
    try {
      const res = await fetch(
        `${API}/initiatives/${batchInitiativeId.value}/tasks/batch`,
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({ tasks: validTasks }),
        },
      );
      if (res.ok) {
        showInitiativeModal.value = false;
        successMessage.value = `${validTasks.length} Task berhasil ditambahkan!`;
        setTimeout(() => (successMessage.value = ""), 3000);
        await fetchInitiatives();
      } else {
        const err = await res
          .json()
          .catch(() => ({ message: "Gagal membuat Task massal" }));
        errorMessage.value = err.message || "Gagal membuat Task massal";
        alert(errorMessage.value);
      }
    } catch (err: any) {
      errorMessage.value = err.message || "Terjadi kesalahan jaringan";
      alert(errorMessage.value);
    } finally {
      saving.value = false;
    }
  }
}

async function handleDelete(ini: any) {
  const isTask = ini.isTaskCard || String(ini.id).startsWith("task-");
  const confirmMsg = isTask
    ? `Hapus Task "${ini.title}"?`
    : `Hapus inisiatif "${ini.title}" beserta seluruh Task di dalamnya?`;

  const ok = await confirmDialog(confirmMsg);
  if (!ok) return;

  try {
    const rawId = isTask
      ? ini.taskId || String(ini.id).replace(/^task-/, "")
      : ini.id;
    const endpoint = isTask
      ? `${API}/initiatives/tasks/${rawId}`
      : `${API}/initiatives/${rawId}`;

    let res = await fetch(endpoint, {
      method: "DELETE",
      headers: getHeaders(),
    });

    if (!res.ok && isTask) {
      res = await fetch(`${API}/tasks/${rawId}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
    }

    if (res.ok) {
      successMessage.value = isTask
        ? "Task berhasil dihapus"
        : "Inisiatif berhasil dihapus";
      setTimeout(() => (successMessage.value = ""), 3000);
      initiatives.value = initiatives.value.filter((item: any) => {
        if (isTask) {
          return (
            item.id !== ini.id &&
            item.taskId !== rawId &&
            item.id !== `task-${rawId}`
          );
        }
        return item.id !== rawId && item.id !== ini.id;
      });
      await fetchInitiatives();
    } else {
      const err = await res.json().catch(() => ({}));
      const msg = err.message || "Gagal menghapus";
      errorMessage.value = msg;
      alert(msg);
    }
  } catch (err: any) {
    const msg = err.message || "Terjadi kesalahan saat menghapus";
    errorMessage.value = msg;
    alert(msg);
  }
}

async function deleteInitiative(id: string) {
  const ini = initiatives.value.find((i: any) => i.id === id);
  if (ini) {
    return handleDelete(ini);
  }
  return handleDelete({ id, title: "inisiatif" });
}

async function handleDeleteTaskFromBucket(task: any, parentIni?: any) {
  const ok = await confirmDialog(`Hapus Task "${task.title}"?`);
  if (!ok) return;
  try {
    const rawId = task.id ? String(task.id).replace(/^task-/, "") : "";
    let res = await fetch(`${API}/initiatives/tasks/${rawId}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!res.ok) {
      res = await fetch(`${API}/tasks/${rawId}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
    }
    if (res.ok) {
      successMessage.value = "Task berhasil dihapus";
      setTimeout(() => (successMessage.value = ""), 3000);
      initiatives.value.forEach((i: any) => {
        if (i.tasks) {
          i.tasks = i.tasks.filter(
            (t: any) => t.id !== rawId && t.id !== task.id,
          );
        }
      });
      initiatives.value = initiatives.value.filter(
        (item: any) => item.id !== `task-${rawId}` && item.taskId !== rawId,
      );
      await fetchInitiatives();
    } else {
      const err = await res.json().catch(() => ({}));
      const msg = err.message || "Gagal menghapus Task";
      errorMessage.value = msg;
      alert(msg);
    }
  } catch (err: any) {
    const msg = err.message || "Terjadi kesalahan saat menghapus Task";
    errorMessage.value = msg;
    alert(msg);
  }
}

function openHeaderAddTaskModal() {
  const firstIni = filteredInitiatives.value[0] || null;
  selectedInitiativeForTask.value = firstIni;
  batchInitiativeId.value = firstIni?.id || "";
  const now = new Date();
  const defaultSprint =
    firstIni?.sprint?.name ||
    firstIni?.sprintMonth ||
    activeSprint.value?.name ||
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const defaultSprintId =
    firstIni?.sprintId || firstIni?.sprint?.id || activeSprint.value?.id || "";

  batchDefaults.value = {
    targetValue: 100,
    unit: "%",
    sprintMonth: defaultSprint,
    sprintId: defaultSprintId,
    assignedTeamMemberId: "",
  };

  taskRows.value = [
    {
      title: "",
      targetValue: 100,
      unit: "%",
      assignedTeamMemberId: "",
      sprintMonth: defaultSprint,
      sprintId: defaultSprintId,
    },
  ];
  showTaskModal.value = true;
}

function openAddTaskModal(ini: any) {
  selectedInitiativeForTask.value = ini;
  batchInitiativeId.value = ini?.id || "";
  const now = new Date();
  const defaultSprint =
    ini?.sprint?.name ||
    ini?.sprintMonth ||
    activeSprint.value?.name ||
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const defaultSprintId =
    ini?.sprintId || ini?.sprint?.id || activeSprint.value?.id || "";

  batchDefaults.value = {
    targetValue: 100,
    unit: "%",
    sprintMonth: defaultSprint,
    sprintId: defaultSprintId,
    assignedTeamMemberId: "",
  };

  taskRows.value = [
    {
      title: "",
      targetValue: 100,
      unit: "%",
      assignedTeamMemberId: "",
      sprintMonth: defaultSprint,
      sprintId: defaultSprintId,
    },
  ];
  showTaskModal.value = true;
}

function addTaskRow() {
  const cat =
    batchDefaults.value._unitCategory ||
    detectUnitCategory(batchDefaults.value.unit);
  taskRows.value.push({
    title: "",
    targetValue: batchDefaults.value.targetValue || 100,
    targetType: batchDefaults.value.targetType || "AT_LEAST",
    unit: batchDefaults.value.unit || "%",
    _unitCategory: cat,
    assignedTeamMemberId: batchDefaults.value.assignedTeamMemberId || "",
    sprintMonth: batchDefaults.value.sprintMonth || "",
  });
}

function removeTaskRow(index: number) {
  if (taskRows.value.length > 1) {
    taskRows.value.splice(index, 1);
  }
}

function applyDefaultsToAllRows() {
  taskRows.value.forEach((r) => {
    r.targetValue = batchDefaults.value.targetValue;
    r.unit = batchDefaults.value.unit;
    r._unitCategory =
      batchDefaults.value._unitCategory ||
      detectUnitCategory(batchDefaults.value.unit);
    r.sprintMonth = batchDefaults.value.sprintMonth;
    r.assignedTeamMemberId = batchDefaults.value.assignedTeamMemberId;
  });
}

function formatRupiahNumber(val: any) {
  if (val === null || val === undefined || val === "" || val === 0) {
    return "";
  }
  const num = Number(val);
  return isNaN(num) ? "" : num.toLocaleString("en-US");
}

function onRowTargetRupiahInput(e: Event, row: any) {
  const input = e.target as HTMLInputElement;
  const rawDigits = input.value.replace(/[^\d]/g, "");
  if (rawDigits === "") {
    row.targetValue = 0;
    input.value = "";
    return;
  }
  const num = parseInt(rawDigits, 10);
  row.targetValue = num;
  input.value = num.toLocaleString("en-US");
}
function getRowUnitCategory(row: any): "Rupiah" | "%" | "Lainnya" {
  if (!row._unitCategory) {
    row._unitCategory = detectUnitCategory(row.unit);
  }
  return row._unitCategory;
}

function onRowUnitCategoryChange(row: any) {
  if (row._unitCategory === "Rupiah") {
    row.unit = "Rupiah (Rp)";
  } else if (row._unitCategory === "%") {
    row.unit = "%";
    const num = Number(row.targetValue) || 0;
    if (num > 100) {
      row.targetValue = 100;
    }
  } else {
    // If switched to Lainnya and current unit is standard Rupiah or %, clear it
    if (row.unit === "Rupiah (Rp)" || row.unit === "%") {
      row.unit = "";
    }
  }
}

function onBatchDefaultsUnitCategoryChange() {
  if (batchDefaults.value._unitCategory === "Rupiah") {
    batchDefaults.value.unit = "Rupiah (Rp)";
  } else if (batchDefaults.value._unitCategory === "%") {
    batchDefaults.value.unit = "%";
    if (batchDefaults.value.targetValue > 100) {
      batchDefaults.value.targetValue = 100;
    }
  } else {
    if (
      batchDefaults.value.unit === "Rupiah (Rp)" ||
      batchDefaults.value.unit === "%"
    ) {
      batchDefaults.value.unit = "";
    }
  }
}

async function saveTasksBatch() {
  const targetId =
    selectedInitiativeForTask.value?.id || batchInitiativeId.value;
  const validTasks = taskRows.value.filter(
    (r) => r.title && r.title.trim().length > 0,
  );

  if (validTasks.length === 0) {
    alert("Setidaknya 1 baris Judul Task wajib diisi");
    return;
  }
  if (!targetId) {
    alert("Inisiatif induk tidak ditemukan");
    return;
  }
  saving.value = true;
  try {
    const res = await fetch(`${API}/initiatives/${targetId}/tasks/batch`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ tasks: validTasks }),
    });
    if (res.ok) {
      showTaskModal.value = false;
      showInitiativeModal.value = false;
      successMessage.value = `${validTasks.length} Task berhasil ditambahkan!`;
      setTimeout(() => (successMessage.value = ""), 3000);
      await fetchInitiatives();
    } else {
      const err = await res.json();
      alert(err.message || "Gagal membuat Task massal");
    }
  } catch (err: any) {
    alert(err.message);
  } finally {
    saving.value = false;
  }
}

async function fetchAllTeams() {
  try {
    const res = await fetch(`${API}/users/teams`, { headers: getHeaders() });
    if (res.ok) allTeams.value = await res.json();
  } catch (err) {}
}

async function fetchAllUsers() {
  try {
    const res = await fetch(`${API}/users`, { headers: getHeaders() });
    if (res.ok) allUsers.value = await res.json();
  } catch (err) {}
}

async function fetchAllDepartments() {
  try {
    const [scopedRes, allRes] = await Promise.all([
      fetch(`${API}/departments`, { headers: getHeaders() }),
      fetch(`${API}/departments?all=true`, { headers: getHeaders() }),
    ]);
    if (scopedRes.ok) allDepartments.value = await scopedRes.json();
    if (allRes.ok) allAvailableDepartments.value = await allRes.json();
  } catch (err) {}
}

onMounted(async () => {
  await Promise.all([
    fetchInitiatives(),
    fetchAllKrs(),
    fetchAllTeams(),
    fetchAllUsers(),
    fetchAllDepartments(),
    fetchMemberProgress(),
    fetchSprints(),
  ]);
  if (isManager.value || isAdmin.value) {
    availableLeaders.value = await fetchAvailableLeaders(
      (auth.user as any)?.department,
    );
  }
  try {
    availableTeamMembers.value = await fetchAvailableTeamMembers(
      (auth.user as any)?.department,
    );
  } catch (err) {}
});
</script>

<style scoped>
.admin-root {
  min-height: 100vh;
  max-width: 1200px;
  margin: 0 auto;
  background: var(--bg-page, #f8fafc);
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.card {
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.header-section {
  padding: 1.25rem 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1.25rem;
  gap: 16px;
}

.title-with-badge {
  display: flex;
  align-items: center;
  gap: 10px;
}

.title-with-badge h2 {
  margin: 0;
  font-size: 1.35rem;
  color: var(--text-primary, #0f172a);
}

.view-badge {
  font-size: 0.75rem;
  font-weight: 700;
  background: rgba(14, 151, 214, 0.12);
  color: #0e97d6;
  padding: 3px 8px;
  border-radius: 6px;
  text-transform: uppercase;
}

.section-desc {
  margin: 4px 0 0 0;
  font-size: 0.85rem;
  color: var(--text-secondary, #64748b);
}

/* Scope Banner */
.scope-banner {
  margin-top: 10px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.82rem;
}

.scope-banner.scope-admin {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #166534;
}
.scope-banner.scope-c_level {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}
.scope-banner.scope-manager {
  background: #fefce8;
  border: 1px solid #fef08a;
  color: #854d0e;
}
.scope-banner.scope-leader {
  background: #faf5ff;
  border: 1px solid #e9d5ff;
  color: #6b21a8;
}
.scope-banner.scope-team {
  background: var(--bg-page);
  border: 1px solid var(--card-border);
  color: #334155;
}

.header-action-group {
  display: flex;
  gap: 10px;
  align-items: center;
}

.primary-btn {
  background: #0e97d6;
  color: #ffffff;
  border: none;
  padding: 8px 16px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.primary-btn:hover {
  background: #0b7bb0;
}

.secondary-btn {
  background: var(--card-bg);
  color: var(--text-primary, #0f172a);
  border: 1px solid var(--border-color, #cbd5e1);
  padding: 8px 14px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  text-decoration: none;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.secondary-btn:hover {
  background: var(--bg-page);
  border-color: #94a3b8;
}

/* Filter Card */
.kanban-filter-card {
  padding: 1rem 1.25rem;
  margin-bottom: 1rem;
}

/* View Switcher */
.view-switcher-bar {
  display: flex;
  gap: 4px;
  margin-top: 12px;
  background: var(--bg-input, #f1f5f9);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 10px;
  padding: 4px;
  width: fit-content;
}

.view-switch-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--text-secondary, #64748b);
  font-size: 0.83rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.view-switch-btn:hover {
  background: rgba(255, 255, 255, 0.8);
  color: var(--text-primary, #0f172a);
}

.view-switch-btn.active {
  background: #0e97d6;
  color: #ffffff;
  box-shadow: 0 1px 3px rgba(14, 151, 214, 0.3);
}

.view-switch-btn.active svg {
  stroke: #ffffff;
}

.search-controls-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
}

.filter-controls-row {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: nowrap;
}

.search-input-wrap {
  position: relative;
  flex: 1;
  min-width: 240px;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted, #94a3b8);
}

.search-input {
  width: 100%;
  padding: 8px 12px 8px 36px;
  border: 1px solid var(--border-color, #cbd5e1);
  border-radius: 8px;
  font-size: 0.85rem;
  background: var(--bg-input, #f8fafc);
  outline: none;
}

.search-input:focus {
  border-color: #0e97d6;
  background: var(--card-bg);
}

.filter-item {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  flex: 1 1 0;
  min-width: 0;
  font-size: 0.85rem;
  color: var(--text-secondary, #475569);
}

.filter-select {
  width: 100%;
  padding: 7px 12px;
  border: 1px solid var(--border-color, #cbd5e1);
  border-radius: 8px;
  background: var(--card-bg);
  font-size: 0.85rem;
  outline: none;
}

/* Kanban Board Layout */
.kanban-board-wrapper {
  width: 100%;
  overflow-x: auto;
  padding-bottom: 12px;
}

.kanban-board {
  display: grid;
  grid-template-columns: repeat(4, minmax(270px, 1fr));
  gap: 16px;
  align-items: start;
  min-width: 1100px;
}

.kanban-column {
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  min-height: 550px;
  transition: all 0.2s ease;
}

.kanban-column.drop-active {
  background: rgba(14, 151, 214, 0.04);
  border: 2px dashed #0e97d6;
}

.column-header {
  padding: 1rem 1.25rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border-color, #e2e8f0);
  border-top-left-radius: 14px;
  border-top-right-radius: 14px;
}

.col-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.col-title-wrap h4 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text-primary, #0f172a);
}

.col-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.col-dot.todo {
  background: #94a3b8;
}
.col-dot.progress {
  background: #0e97d6;
}
.col-dot.done {
  background: #10b981;
}
.col-dot.drop {
  background: #ef4444;
}

.col-count-badge {
  font-size: 0.78rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 12px;
  background: var(--bg-input, #f1f5f9);
  color: var(--text-secondary, #475569);
}

.column-cards-list {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}

.kanban-empty-col {
  text-align: center;
  padding: 2.5rem 1rem;
  color: var(--text-muted, #94a3b8);
  font-size: 0.85rem;
  border: 1px dashed var(--border-color, #e2e8f0);
  border-radius: 10px;
}

/* Kanban Card */
.kanban-card {
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 10px;
  padding: 1rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
  transition: all 0.2s ease;
  position: relative;
}

.kanban-card:hover {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  border-color: #cbd5e1;
  transform: translateY(-2px);
}

.card-in-progress {
  border-left: 4px solid #0e97d6;
}

.card-done {
  border-left: 4px solid #10b981;
  background: #fafcfb;
}

.card-drop {
  border-left: 4px solid #ef4444;
  background: #fef2f2;
  opacity: 0.85;
}

.card-top-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.card-kr-badge {
  font-size: 0.72rem;
  color: #0b7bb0;
  background: rgba(14, 151, 214, 0.08);
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
  max-width: 180px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.perspective-pill {
  font-size: 0.68rem;
  font-weight: 600;
  padding: 2px 5px;
  border-radius: 4px;
  text-transform: uppercase;
}

.perspective-pill.financial {
  background: #e0f2fe;
  color: #0284c7;
}
.perspective-pill.customer {
  background: #fef3c7;
  color: #d97706;
}
.perspective-pill.internal_process {
  background: #f3e8ff;
  color: #9333ea;
}
.perspective-pill.learning_growth {
  background: #d1fae5;
  color: #059669;
}

.completed-checkmark-badge {
  font-size: 0.72rem;
  font-weight: 700;
  color: #10b981;
}

.card-title {
  margin: 0 0 6px 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary, #0f172a);
  line-height: 1.35;
}

.card-title.text-done {
  color: #475569;
}

.card-title.text-drop {
  color: #64748b;
  text-decoration: line-through;
}

.dropped-badge {
  font-size: 0.72rem;
  font-weight: 700;
  color: #ef4444;
}

.card-desc {
  margin: 0 0 8px 0;
  font-size: 0.8rem;
  color: var(--text-secondary, #64748b);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-target-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  margin-bottom: 8px;
}

.target-label {
  color: var(--text-muted, #94a3b8);
}

.target-val {
  color: var(--text-primary, #0f172a);
}

.weight-badge-mini {
  font-size: 0.72rem;
  background: var(--bg-input, #f1f5f9);
  color: var(--text-secondary, #475569);
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: auto;
  border: 1px solid var(--border-color, #cbd5e1);
}

.weight-hint {
  font-size: 0.78rem;
  color: var(--text-secondary, #475569);
  margin: 4px 0 0;
}

.weight-hint-warning {
  color: #dc2626;
  font-weight: 600;
}

.card-tasks-summary {
  margin-bottom: 8px;
}

.task-count-tag {
  font-size: 0.75rem;
  background: var(--bg-page);
  color: #475569;
  padding: 3px 8px;
  border-radius: 6px;
  display: inline-block;
}

.task-count-tag.in-progress {
  background: rgba(14, 151, 214, 0.08);
  color: #0b7bb0;
}

.card-footer-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--border-color, #f1f5f9);
  padding-top: 8px;
  margin-top: 4px;
}

.card-team-owner {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.team-tag {
  font-size: 0.72rem;
  background: #e2e8f0;
  color: #334155;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.owner-tag {
  font-size: 0.72rem;
  color: var(--text-secondary, #475569);
  font-weight: 500;
}

.card-hover-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--border-color, #e2e8f0);
  gap: 12px;
}

.left-actions,
.move-actions {
  display: flex;
  gap: 4px;
}

.action-btn {
  background: var(--bg-page);
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 3px 7px;
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.15s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.action-btn:hover {
  background: #e2e8f0;
}

.action-btn.danger:hover {
  background: #fee2e2;
  border-color: #fca5a5;
  color: #dc2626;
}

.move-btn {
  background: var(--card-bg);
  border: 1px solid #0e97d6;
  color: #0e97d6;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.move-btn:hover {
  background: rgba(14, 151, 214, 0.08);
}

.move-btn.primary {
  background: #0e97d6;
  color: #ffffff;
}

.move-btn.primary:hover {
  background: #0b7bb0;
}

/* Modals */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}

.modal-box {
  background: var(--card-bg);
  border-radius: 16px;
  width: 95%;
  max-width: 720px;
  max-height: calc(100dvh - 32px);
  max-height: calc(100vh - 32px);
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  overflow: hidden;
  box-sizing: border-box;
}

.modal-header {
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--card-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.15rem;
  color: #0f172a;
}

.modal-close-btn {
  background: transparent;
  border: none;
  font-size: 1.5rem;
  color: #94a3b8;
  cursor: pointer;
}

.modal-body-scroll {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.modal-body-scroll label {
  font-size: 0.83rem;
  font-weight: 600;
  color: #334155;
}

.form-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.85rem;
  outline: none;
}

.form-input:focus {
  border-color: #0e97d6;
}

.form-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--card-border);
  background: var(--bg-page);
}

.alert {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.alert-error {
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid #fca5a5;
}

.alert-success {
  background: #d1fae5;
  color: #065f46;
  border: 1px solid #6ee7b7;
}

/* ─── MEMBER 100% ACHIEVEMENT WIDGET STYLES ─── */
.member-achievement-card {
  margin-bottom: 20px;
  padding: 20px;
}

.widget-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-primary, #0f172a);
  margin: 0;
}

.ach-controls-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.ach-control-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ach-control-item label {
  font-size: 0.78rem;
  font-weight: 600;
  color: #64748b;
  white-space: nowrap;
}

.ach-filter-select {
  padding: 5px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 500;
  background: var(--card-bg);
  color: #1e293b;
  outline: none;
  cursor: pointer;
}

.ach-filter-select:focus {
  border-color: #0e97d6;
}

.visibility-notice {
  font-size: 0.78rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 20px;
}

.team-notice {
  background: rgba(239, 68, 68, 0.12);
  color: #dc2626;
}
.leader-notice {
  background: rgba(14, 151, 214, 0.12);
  color: #0e97d6;
}
.manager-notice {
  background: rgba(124, 58, 237, 0.12);
  color: #7c3aed;
}
.admin-notice {
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
}

.member-achievement-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
  margin-top: 16px;
}

.member-ach-card {
  background: var(--bg-input, #f8fafc);
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.member-ach-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.member-ach-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.member-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.member-avatar {
  font-size: 1.2rem;
}

.member-name {
  font-weight: 600;
  font-size: 0.88rem;
  color: var(--text-primary, #0f172a);
  display: block;
}

.member-role-badge {
  font-size: 0.68rem;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 600;
  text-transform: uppercase;
  background: #e2e8f0;
  color: #475569;
}
.member-role-badge.leader {
  background: #e0f2fe;
  color: #0284c7;
}
.member-role-badge.manager {
  background: #f3e8ff;
  color: #7e22ce;
}
.member-role-badge.team {
  background: #ecfdf5;
  color: #047857;
}

.member-pct-wrap {
  text-align: right;
}

.member-pct-val {
  font-size: 1.25rem;
  font-weight: 800;
  display: block;
}

.member-pct-lbl {
  font-size: 0.68rem;
  color: var(--text-secondary, #64748b);
}

.member-progress-track {
  width: 100%;
  height: 7px;
  background: #e2e8f0;
  border-radius: 4px;
  overflow: hidden;
}

.member-progress-bar {
  height: 100%;
  border-radius: 4px;
  transition: width 0.4s ease;
}

.ach-high {
  color: #10b981;
  background: #10b981;
}
.ach-mid {
  color: #0e97d6;
  background: #0e97d6;
}
.ach-low {
  color: #dc2626;
  background: #fca5a5;
}

.member-ach-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  color: var(--text-secondary, #64748b);
}

.dept-tag {
  background: var(--card-bg);
  border: 1px solid #cbd5e1;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 0.7rem;
}

.owner-ach-pill {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  margin-left: 4px;
  background: rgba(14, 151, 214, 0.15);
}

/* ─── DATE RANGE, SPRINT & ACHIEVED VALUE STYLES ─── */
.card-dates-sprint-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 6px 0;
}

.sprint-pill {
  font-size: 0.72rem;
  font-weight: 700;
  background: var(--bg-page);
  color: #475569;
  border: 1px solid #cbd5e1;
  padding: 2px 7px;
  border-radius: 6px;
}

.date-range-pill {
  font-size: 0.72rem;
  font-weight: 600;
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  padding: 2px 7px;
  border-radius: 6px;
}

.date-range-pill.overdue {
  background: #fef2f2;
  color: #dc2626;
  border-color: #fca5a5;
  font-weight: 700;
}

.card-achieved-row {
  background: rgba(16, 185, 129, 0.08);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: 8px;
  padding: 6px 10px;
  margin: 6px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
}

.achieved-label {
  color: #065f46;
  font-weight: 600;
}

.achieved-val {
  color: #047857;
  font-weight: 800;
}

/* Card Type Differentiation Styles */
.kanban-card.task-card-type {
  background: #f0f9ff !important;
  border-left: 4px solid #0284c7 !important;
  box-shadow: 0 2px 5px rgba(2, 132, 199, 0.12);
}

.kanban-card.ini-card-type {
  background: var(--card-bg);
  border-left: 4px solid #3b82f6;
}

.card-type-pill {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.card-type-pill.task {
  background: #e0f2fe;
  color: #0369a1;
  border: 1px solid #bae6fd;
}

.card-type-pill.initiative {
  background: var(--bg-page);
  color: #475569;
  border: 1px solid #cbd5e1;
}

/* Cross-Department Amber Styling */
.kanban-card.cross-dept-card-type {
  background: #fffdf5 !important;
  border-left: 4px solid #f59e0b !important;
  box-shadow: 0 2px 6px rgba(245, 158, 11, 0.15) !important;
}

.card-type-pill.cross-dept {
  background: #fef3c7;
  color: #b45309;
  border: 1px solid #fde68a;
  cursor: pointer;
}
.card-type-pill.cross-dept:hover {
  background: #fde68a;
}

.card-type-pill.need-info {
  background: #fee2e2;
  color: #b91c1c;
  border: 1px solid #fca5a5;
  font-weight: 800;
}

.cross-dept-cta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 6px 0 8px 0;
}

.cross-dept-thread-btn {
  background: #fffbeb;
  color: #b45309;
  border: 1px solid #fcd34d;
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: background 0.15s ease;
}
.cross-dept-thread-btn:hover {
  background: #fef3c7;
}

.cross-dept-link-btn {
  background: var(--bg-page);
  color: #2563eb;
  border: 1px solid #cbd5e1;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: background 0.15s ease;
}
.cross-dept-link-btn:hover {
  background: #e2e8f0;
}

.amber-outline-btn {
  background: #fffbeb !important;
  color: #b45309 !important;
  border: 1px solid #fcd34d !important;
  font-weight: 700 !important;
}
.amber-outline-btn:hover {
  background: #fef3c7 !important;
}

/* Bulk Task Modal Styles */
.modal-box-large {
  max-width: 960px !important;
  width: 96% !important;
}

.batch-defaults-card {
  background: var(--bg-page);
  border: 1px dashed #cbd5e1;
  border-radius: 8px;
  padding: 12px 16px;
}
.batch-defaults-title {
  font-size: 13px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 8px;
}
.form-row-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}
@media (max-width: 768px) {
  .form-row-4 {
    grid-template-columns: repeat(2, 1fr);
  }
}
.btn-text-action {
  background: none;
  border: none;
  color: #2563eb;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}
.btn-text-action:hover {
  text-decoration: underline;
}

.task-rows-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.btn-add-row {
  background: #eff6ff;
  color: #2563eb;
  border: 1px solid #bfdbfe;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.btn-add-row:hover {
  background: #dbeafe;
}

.task-rows-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 340px;
  overflow-y: auto;
  padding-right: 4px;
}
.task-row-card {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 8px;
  padding: 8px 12px;
}
.task-row-num {
  font-size: 13px;
  font-weight: 700;
  color: #64748b;
  width: 20px;
  text-align: center;
  flex-shrink: 0;
}
.task-row-fields {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.row-title {
  flex: 3;
  min-width: 140px;
  margin-bottom: 0 !important;
}
.row-target {
  flex: 1;
  min-width: 75px;
  margin-bottom: 0 !important;
}
.row-type {
  width: 60px;
  min-width: 55px;
  flex-shrink: 0;
  margin-bottom: 0 !important;
}
.row-unit-group {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1.5;
  min-width: 160px;
  flex-shrink: 0;
}
.row-unit-select {
  flex: 1;
  min-width: 70px;
  margin-bottom: 0 !important;
  padding: 6px 6px;
}
.row-unit-custom {
  flex: 1.3;
  min-width: 80px;
  margin-bottom: 0 !important;
  padding: 6px 8px;
}
.row-assignee {
  flex: 2;
  min-width: 120px;
  margin-bottom: 0 !important;
}
.btn-remove-row {
  background: #fef2f2;
  color: #ef4444;
  border: 1px solid #fecaca;
  border-radius: 6px;
  width: 32px;
  height: 32px;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn-remove-row:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.btn-remove-row:hover:not(:disabled) {
  background: #fee2e2;
}

.pic-checkbox-box {
  max-height: 160px;
  overflow-y: auto;
  border: 1px solid var(--border-color, #e2e8f0);
  border-radius: 8px;
  padding: 8px 10px;
  background: var(--bg-card, #ffffff);
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 6px;
}
.pic-check-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-main, #1e293b);
  cursor: pointer;
  padding: 3px 0;
  user-select: none;
}
.pic-check-item input[type="checkbox"] {
  cursor: pointer;
  width: 15px;
  height: 15px;
  accent-color: #2563eb;
}
.multi-pic-info-note {
  padding: 8px 12px;
  background: #eff6ff;
  border-left: 3px solid #3b82f6;
  border-radius: 4px;
  font-size: 12px;
  color: #1e40af;
  line-height: 1.4;
  margin-bottom: 8px;
}

.bg-green {
  background: #dcfce7;
  color: #166534;
}
.bg-yellow {
  background: #fef08a;
  color: #854d0e;
}
.bg-red {
  background: #fee2e2;
  color: #991b1b;
}
.bg-gray {
  background: var(--bg-page);
  color: #475569;
}
</style>
