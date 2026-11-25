<script setup>
// Guide, Email channel (Figma): 1 Send Your First Email · 2 Set up your Email (Required, Add domain -> "Authenticate your Domain")
// · 3 Broadcast (Email Templates, Upload Contacts). Sending, templates and domains need APIs that are not in the docs yet.
import { ref, computed } from 'vue';
import Icon from './DashIcon.vue';
import StepCard from './StepCard.vue';
import AddDomainModal from './AddDomainModal.vue';

const openStep = ref(2); // the Required step is open, as in the design
const toggleStep = (n) => { openStep.value = openStep.value === n ? 0 : n; };

const to = ref('');
const from = ref('');
const subject = ref('');
const body = ref('');
const recipients = computed(() => to.value.split(/[\s,;]+/).filter(Boolean));

const addingDomain = ref(false);
const flash = ref('');
function domainAdded(d) { flash.value = `${d} added. Next, add the DNS records to verify it.`; setTimeout(() => (flash.value = ''), 6000); }
</script>

<template>
  <StepCard :num="1" title="Send Your First Email" :open="openStep === 1" @toggle="toggleStep(1)">
    <p class="intro">Reach your audience by composing and sending your first email. Share updates, promotions, and announcements with your customers.</p>
    <div class="two">
      <form class="compose" @submit.prevent>
        <h3>Send an email</h3>

        <label for="em-to">Recipients</label>
        <div class="sel"><input id="em-to" v-model="to" type="text" placeholder="e.g. jane@example.com, joe@example.com" autocomplete="off" /></div>
        <RouterLink to="/contacts" class="from-contacts">Add from contacts</RouterLink>

        <label for="em-from">From</label>
        <div class="sel"><input id="em-from" v-model="from" type="email" placeholder="you@yourdomain.com" autocomplete="off" /></div>

        <label for="em-sub">Subject</label>
        <div class="sel"><input id="em-sub" v-model="subject" type="text" autocomplete="off" /></div>

        <label for="em-msg">Message</label>
        <textarea id="em-msg" v-model="body" rows="5"></textarea>
        <p class="count">{{ body.length }} characters<span v-if="recipients.length"> · {{ recipients.length }} recipient{{ recipients.length === 1 ? '' : 's' }}</span></p>

        <button class="send" type="submit" disabled title="Sending isn't available yet">Send email</button>
        <p class="note">Sending will be enabled once the messaging API is available.</p>
      </form>

      <div class="mailprev" aria-label="Email preview">
        <p class="mp-row"><span>From</span>{{ from || 'you@yourdomain.com' }}</p>
        <p class="mp-row"><span>To</span>{{ recipients[0] || 'recipient@example.com' }}<template v-if="recipients.length > 1"> +{{ recipients.length - 1 }}</template></p>
        <p class="mp-sub" :class="{ empty: !subject }">{{ subject || 'Subject' }}</p>
        <div class="mp-body" :class="{ empty: !body }">{{ body || 'Your message will appear here.' }}</div>
      </div>
    </div>
  </StepCard>

  <StepCard :num="2" title="Set up your Email." required :open="openStep === 2" @toggle="toggleStep(2)">
    <p class="intro tight">Add your custom domain to start sending emails using your own branded email address. Follow the setup process to connect your domain, configure the required DNS records, and verify your domain ownership. Once verified, you'll be ready to send professional emails that reflect your brand identity.</p>
    <p class="intro tight">Ensure your domain is properly configured and authenticated to improve email deliverability, build trust with your recipients, and keep your communications consistent with your brand.</p>
    <p v-if="flash" class="flash left" role="status">{{ flash }}</p>
    <button type="button" class="send add-domain" @click="addingDomain = true">Add domain</button>
  </StepCard>

  <StepCard :num="3" title="Broadcast for sending one-way Emails." :open="openStep === 3" @toggle="toggleStep(3)">
    <p class="intro">Send one-way email campaigns to multiple recipients for announcements, promotions, and important updates.</p>
    <div class="opts2">
      <article class="ocard">
        <h4><span class="tile round ink"><Icon name="template" :size="30" /></span>Email Templates</h4>
        <p>Add reusable email templates to save time and make your workflow simple.</p>
        <button type="button" class="ulink" disabled title="Templates aren't available yet">Upload template</button>
      </article>
      <article class="ocard">
        <h4><span class="tile round green"><Icon name="contactbook" :size="30" /></span>Upload Contacts</h4>
        <p>Add and organize your contacts for easy access when creating and sending email campaigns.</p>
        <RouterLink to="/contacts" class="ulink">Upload contacts</RouterLink>
      </article>
    </div>
  </StepCard>

  <AddDomainModal :open="addingDomain" @close="addingDomain = false" @added="domainAdded" />
</template>
