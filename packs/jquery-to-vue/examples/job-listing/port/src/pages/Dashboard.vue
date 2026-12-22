<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';

import { type Job, request, storedUser } from '../api';
import SiteFooter from '../components/SiteFooter.vue';
import { fadeIn, fadeOut, stopFade } from '../fade';

// The original binds its handlers only for a stored admin (`if (userData && userData.is_admin)`), and Logout for anyone (state.07).
const user = storedUser();
const allowed = !!(user && user.is_admin);

// Which panel is shown: jQuery kept it in each element's `display` (fade.01, fade.02)
const shown = reactive({ create: false, table: true, edit: false });
const rows = ref<Job[]>([]);

// #toast: jQuery sets its text and adds one class, and takes that class off again after 5 s, leaving the text (state.08)
const toast = reactive({ text: '', cls: '' as '' | 'error' | 'success' });
const showToast = (text: string, cls: 'error' | 'success') => {
  toast.text = text;
  toast.cls = cls;
  window.setTimeout(() => {
    if (toast.cls === cls) toast.cls = '';
  }, 5000);
};

// The create form's fields (dom.04); the selects are read by their selected option's text, which the original sends (dom.14)
const form = reactive({ title: '', description: '', company: '', location: '', amount: '' });
const jobType = ref<HTMLSelectElement | null>(null);
const industry = ref<HTMLSelectElement | null>(null);
const selectedText = (s: HTMLSelectElement | null) => s?.selectedOptions[0]?.text ?? '';

// The update form: filled from GET /jobs/:id (dom.05); its selects' option texts live in state, because the original "selects" a
// value by renaming the selected option (dom.13)
const JOB_TYPES = ['Part Time', 'Full Time', 'Contract'];
const INDUSTRIES = ['IT & Software Development', 'Education', 'Entertainment'];
const edit = reactive({ title: '', description: '', company: '', location: '', amount: '' });
const typeLabels = ref([...JOB_TYPES]);
const industryLabels = ref([...INDUSTRIES]);
const jobTypeU = ref<HTMLSelectElement | null>(null);
const industryU = ref<HTMLSelectElement | null>(null);
// #job_id is hidden and has no value attribute until a job is opened: it is written by hand, as `$('#job_id').val(id)` does
const jobId = ref<HTMLInputElement | null>(null);

// getJobListing(): GET /jobs, rows added to what the table holds (dom.10)
const getJobListing = async () => {
  const list = await request<Job[]>('GET', '/jobs');
  if (list?.length) rows.value = [...rows.value, ...list];
};
const backToTable = () => {
  shown.edit = false;
  shown.create = false;
  shown.table = true;
};

onMounted(() => {
  if (!allowed) {
    window.location.href = 'signin.html';
    return;
  }
  getJobListing();
});

async function submitCreate() {
  if (!allowed) return;
  const job_type = selectedText(jobType.value);
  const ind = selectedText(industry.value);
  const { title, description, company, amount, location } = form;
  if (!title || !description || !company || !job_type || !ind || !amount || !location) {
    showToast('All fields are required', 'error');
    return;
  }
  const date = new Date();
  const newJob = {
    title,
    description,
    company,
    job_type,
    industry: ind,
    amount,
    location,
    posted_date: `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`,
    posted_by: user?.id,
  };
  if ((await request('POST', '/jobs', newJob)) === undefined) return;
  // `$('#job_listing_summary').empty()` then a new GET: the server's order (dom.11)
  rows.value = [];
  getJobListing();
  backToTable();
  showToast('Job successfully created', 'success');
}

async function openEdit(id: Job['id']) {
  if (!allowed) return;
  shown.create = false;
  shown.table = false;
  shown.edit = true;
  const job = await request<Job>('GET', `/jobs/${id}`);
  if (!job) return;
  edit.title = job.title;
  edit.description = job.description;
  // `$('#job_type_u option:selected').text(x)` renames the option that is selected; nothing is selected by it
  const ti = jobTypeU.value?.selectedIndex ?? 0;
  typeLabels.value = typeLabels.value.map((x, i) => (i === ti ? job.job_type : x));
  const ii = industryU.value?.selectedIndex ?? 0;
  industryLabels.value = industryLabels.value.map((x, i) => (i === ii ? job.industry : x));
  edit.company = job.company;
  edit.amount = job.amount;
  edit.location = job.location;
  if (jobId.value) jobId.value.value = String(job.id);
}

async function submitEdit() {
  if (!allowed) return;
  const formData = {
    title: edit.title,
    description: edit.description,
    company: edit.company,
    job_type: selectedText(jobTypeU.value),
    industry: selectedText(industryU.value),
    amount: edit.amount,
    location: edit.location,
  };
  if ((await request('PATCH', `/jobs/${jobId.value?.value ?? ''}`, formData)) === undefined) return;
  rows.value = [];
  getJobListing();
  backToTable();
  showToast('Job successfully updated', 'success');
}

async function remove(id: Job['id']) {
  if (!allowed) return;
  if ((await request('DELETE', `/jobs/${id}`)) === undefined) return;
  // `$('#job_record_<id>').remove()`: the other rows keep their place (dom.12)
  rows.value = rows.value.filter((j) => j.id !== id);
  showToast('Job successfully deleted', 'success');
}

function openCreate() {
  if (!allowed) return;
  shown.edit = false;
  shown.table = false;
  shown.create = true;
}

function logout() {
  if (storedUser()) {
    localStorage.removeItem('jsonServerUser');
    window.location.href = 'signin.html';
  }
}
</script>

<template>
  <nav>
    <span>logo</span>
    <button class="float-right btn-logout" id="logout" @click.prevent="logout">Logout</button>
  </nav>
  <main>
    <div class="container mt-2">
      <div class="row mb-3">
        <div class="col-md-12 px-0">
          <button class="btn btn-view" id="job_registration_btn" @click="openCreate">Create Job</button>
          <button class="btn btn-view" id="job_listing_btn" @click.prevent="allowed && backToTable()">Job Listings</button>
        </div>
      </div>
      <h6 id="toast" :class="['col-sm-10 offset-md-3 col-md-8 text-center', toast.cls]">{{ toast.text }}</h6>
      <Transition :css="false" @enter="fadeIn" @leave="fadeOut" @enter-cancelled="stopFade" @leave-cancelled="stopFade">
      <form v-show="shown.create" id="createJobForm" class="mt-4 mb-5" @submit.prevent="submitCreate">
        <div class="form-group row">
          <label for="title" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Job Title</label>
          <div class="col-sm-10 col-md-6">
            <input type="text" class="form-control" id="title" required v-model="form.title">
          </div>
        </div>
        <div class="form-group row">
          <label for="job_type" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Job Type</label>
          <div class="col-sm-10 col-md-6">
            <select class="custom-select my-1 mr-sm-2" id="job_type" ref="jobType">
              <option v-for="(label, i) in JOB_TYPES" :key="i" :value="String(i + 1)">{{ label }}</option>
            </select>
          </div>
        </div>
        <div class="form-group row">
          <label for="description" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Description</label>
          <div class="col-sm-10 col-md-6">
            <textarea class="form-control" id="description" rows="3" required v-model="form.description"></textarea>
          </div>
        </div>
        <div class="form-group row">
          <label for="industry" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Industry</label>
          <div class="col-sm-10 col-md-6">
            <select class="custom-select my-1 mr-sm-2" id="industry" ref="industry">
              <option v-for="(label, i) in INDUSTRIES" :key="i" :value="String(i + 1)">{{ label }}</option>
            </select>
          </div>
        </div>
        <div class="form-group row">
          <label for="company" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Company</label>
          <div class="col-sm-10 col-md-6">
            <input type="text" class="form-control" id="company" required v-model="form.company">
          </div>
        </div>
        <div class="form-group row">
          <label for="location" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Location</label>
          <div class="col-sm-10 col-md-6">
            <input type="text" class="form-control" id="location" required v-model="form.location">
          </div>
        </div>
        <div class="form-group row">
          <label for="amount" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Salary</label>
          <div class="col-sm-10 col-md-6">
            <input type="text" class="form-control" id="amount" required v-model="form.amount">
          </div>
        </div>
        <div class="form-group row">
          <div class="col-sm-10 col-md-6 offset-md-3">
            <input type="submit" class="btn btn-view" value="Create Job">
          </div>
        </div>
      </form>
      </Transition>
      <div class="row">
        <Transition :css="false" @enter="fadeIn" @leave="fadeOut" @enter-cancelled="stopFade" @leave-cancelled="stopFade">
        <table v-show="shown.table" id="job_listing_table" class="table table-bordered mt-4">
          <thead class="thead-light">
            <tr>
              <th scope="col">ID</th>
              <th scope="col">JOB TITLE</th>
              <th scope="col">COMPANY</th>
              <th scope="col">ACTIONS</th>
            </tr>
          </thead>
          <tbody id="job_listing_summary">
            <tr v-for="job in rows" :key="job.id" :id="`job_record_${job.id}`">
              <th scope="row">{{ job.id }}</th>
              <td>{{ job.title }}</td>
              <td>{{ job.company }}</td>
              <td><button class="edit btn btn-light mr-3" :data-id="job.id" @click="openEdit(job.id)">Update</button><button class="delete btn btn-danger" :data-id="job.id" @click="remove(job.id)">Delete</button></td>
            </tr>
          </tbody>
        </table>
        </Transition>
      </div>
      <Transition :css="false" @enter="fadeIn" @leave="fadeOut" @enter-cancelled="stopFade" @leave-cancelled="stopFade">
      <form v-show="shown.edit" id="editJobForm" class="mt-4 mb-5" @submit.prevent="submitEdit">
        <div class="form-group row">
          <label for="title_u" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Job Title</label>
          <div class="col-sm-10 col-md-6">
            <input type="text" class="form-control" id="title_u" v-model="edit.title">
          </div>
        </div>
        <div class="form-group row">
          <label for="job_type_u" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Job Type</label>
          <div class="col-sm-10 col-md-6">
            <select class="custom-select my-1 mr-sm-2" id="job_type_u" ref="jobTypeU">
              <option v-for="(label, i) in typeLabels" :key="i" :value="String(i + 1)">{{ label }}</option>
            </select>
          </div>
        </div>
        <div class="form-group row">
          <label for="description_u" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Description</label>
          <div class="col-sm-10 col-md-6">
            <textarea class="form-control" id="description_u" rows="3" v-model="edit.description"></textarea>
          </div>
        </div>
        <div class="form-group row">
          <label for="industry_u" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Industry</label>
          <div class="col-sm-10 col-md-6">
            <select class="custom-select my-1 mr-sm-2" id="industry_u" ref="industryU">
              <option v-for="(label, i) in industryLabels" :key="i" :value="String(i + 1)">{{ label }}</option>
            </select>
          </div>
        </div>
        <div class="form-group row">
          <label for="company_u" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Company</label>
          <div class="col-sm-10 col-md-6">
            <input type="text" class="form-control" id="company_u" v-model="edit.company">
          </div>
        </div>
        <div class="form-group row">
          <label for="location_u" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Location</label>
          <div class="col-sm-10 col-md-6">
            <input type="text" class="form-control" id="location_u" v-model="edit.location">
          </div>
        </div>
        <div class="form-group row">
          <label for="amount_u" class="col-sm-2 col-md-1 offset-md-3 col-form-label">Salary</label>
          <div class="col-sm-10 col-md-6">
            <input type="text" class="form-control" id="amount_u" v-model="edit.amount">
          </div>
        </div>
        <div class="form-group row">
          <div class="col-sm-10 col-md-6 offset-md-3">
            <input id="job_id" type="hidden" ref="jobId">
            <input type="submit" class="btn btn-view" value="Update">
          </div>
        </div>
      </form>
      </Transition>
    </div>
  </main>
  <SiteFooter />
</template>
