import { Router } from 'express'
import { changePassword, me, requestCode, teamLogin, verifyCode } from '../controllers/authController.js'
import { createEnquiry } from '../controllers/enquiryController.js'
import { agreeStart, askForSomething, getAccount, updateAccount } from '../controllers/accountController.js'
import { addBusiness, addNote, addTeamMember, deleteBusiness, getBusiness, listBusinesses, listTeam, updateBusiness, updateTeamMember } from '../controllers/crmController.js'
import { addItem, addMeasure, changeItem, changeMeasure, removeItem, removeMeasure } from '../controllers/recordController.js'
import { addCandidate, changeCandidate, deleteCandidate, listCandidates } from '../controllers/candidateController.js'
import { checkWebhook, listChats, listMessages, sendMessage, takeWebhook } from '../controllers/whatsappController.js'
import { only, protect } from '../middleware/auth.js'
import { codeLimit, enquiryLimit, jobLimit, loginLimit, requestLimit, verifyLimit } from '../middleware/limits.js'

const api = Router()

api.post('/enquiries', enquiryLimit, createEnquiry)
api.post('/candidates', jobLimit, addCandidate)

api.get('/whatsapp/webhook', checkWebhook)
api.post('/whatsapp/webhook', takeWebhook)

api.post('/auth/code', codeLimit, requestCode)
api.post('/auth/verify', verifyLimit, verifyCode)
api.post('/auth/team', loginLimit, teamLogin)
api.get('/auth/me', protect, me)
api.post('/auth/password', protect, only('staff', 'admin'), changePassword)

api.get('/account', protect, only('customer'), getAccount)
api.patch('/account', protect, only('customer'), updateAccount)
api.post('/account/requests', protect, only('customer'), requestLimit, askForSomething)
api.post('/account/measures/:id/agree', protect, only('customer'), agreeStart)

const crm = Router()
crm.use(protect, only('staff', 'admin'))
crm.get('/businesses', listBusinesses)
crm.post('/businesses', addBusiness)
crm.get('/businesses/:id', getBusiness)
crm.patch('/businesses/:id', updateBusiness)
crm.delete('/businesses/:id', only('admin'), deleteBusiness)
crm.post('/businesses/:id/notes', addNote)
crm.post('/businesses/:id/records/:kind', addItem)
crm.patch('/businesses/:id/records/:kind/:item', changeItem)
crm.delete('/businesses/:id/records/:kind/:item', removeItem)
crm.post('/businesses/:id/measures', addMeasure)
crm.patch('/businesses/:id/measures/:item', changeMeasure)
crm.delete('/businesses/:id/measures/:item', removeMeasure)
crm.get('/chats', listChats)
crm.get('/businesses/:id/messages', listMessages)
crm.post('/businesses/:id/messages', sendMessage)
crm.get('/candidates', listCandidates)
crm.patch('/candidates/:id', changeCandidate)
crm.delete('/candidates/:id', deleteCandidate)
crm.get('/team', listTeam)
crm.post('/team', only('admin'), addTeamMember)
crm.patch('/team/:id', only('admin'), updateTeamMember)
api.use('/crm', crm)

export default api
