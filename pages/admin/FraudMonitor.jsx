import React, { useEffect, useState } from 'react'
import api from '../../api/client'

/**
 * FRAUD MONITORING DASHBOARD
 * 
 * This component displays a comprehensive fraud monitoring dashboard with 4 main tabs:
 * 1. ALERTS - Real-time fraud alerts with severity levels
 * 2. ANOMALIES - Detected unusual patterns and behaviors
 * 3. TRANSACTION MONITORING - Detailed transaction analysis with fraud risk scoring
 * 4. AUDIT REPORTS - Historical audit logs of fraud actions
 * 
 * FRAUD CHECK INTEGRATION: Fraud check data is integrated directly into the Transaction model.
 * Each transaction includes fraud_check_score, fraud_check_date, fraud_check_reason, fraud_check_status
 */
export default function FraudMonitor(){
  // ===== STATE MANAGEMENT =====
  const [tab, setTab] = useState('Alerts') // Currently active tab
  
  // ALERTS TAB DATA
  // Displays: severity (HIGH/MEDIUM/LOW), message (alert description), refTxnId (reference transaction)
  const [alerts, setAlerts] = useState([])
  
  // ANOMALIES TAB DATA  
  // Displays: title (anomaly name), detail (detailed description of the anomaly)
  const [anoms, setAnoms] = useState([])
  
  // AUDIT REPORTS TAB DATA
  // Displays: userName (who performed action), action (what action), date (when it was done)
  const [audit, setAudit] = useState([])
  
  // TRANSACTION MONITORING TAB DATA
  // Raw transaction data from backend API
  // Includes fraud check fields: fraudCheckScore, fraudCheckDate, fraudCheckReason, fraudCheckStatus
  const [txns, setTxns] = useState([])
  
  // Filtered transaction data based on search and filter criteria
  const [filteredTxns, setFilteredTxns] = useState([])
  
  // FILTER STATE - For Transaction Monitoring tab
  // Used to search by: ID, cardholder name, merchant, country, or amount
  const [searchText, setSearchText] = useState('')
  
  // Risk Level Filter: 'All', 'LOW', 'MEDIUM', 'HIGH'
  // Indicates probability of fraud: LOW (< 25%), MEDIUM (25-75%), HIGH (> 75%)
  const [riskFilter, setRiskFilter] = useState('All')
  
  // Status Filter: 'All', 'OK', 'REVIEW', 'BLOCKED'
  // Status meanings:
  // - OK: Transaction is legitimate/verified
  // - REVIEW: Transaction flagged for manual review by fraud analyst
  // - BLOCKED: Transaction blocked due to high fraud risk
  const [statusFilter, setStatusFilter] = useState('All')

  // ===== DATA FETCHING EFFECT =====
  // This effect runs ONCE when component mounts
  // It fetches all fraud-related data from backend API endpoints
  useEffect(() => {
    (async () => {
      try {
        // ALERTS ENDPOINT
        // Returns: Array of FraudAlert objects
        // Data structure: { id, severity, message, refTxnId }
        // Display: Severity badge + Alert message
        // Used for: Real-time alerts display in "Alerts" tab
        const a = await api.get('/admin/fraud/alerts')
        setAlerts(a.data || [])
      } catch (_) {
        setAlerts([])
      }
      
      try {
        // ANOMALIES ENDPOINT
        // Returns: Array of Anomaly objects
        // Data structure: { id, title, detail }
        // Display: Title (bold) + Detailed description
        // Used for: Detecting unusual patterns in "Anomalies" tab
        // Examples: "Unusual spending pattern", "Multiple failed transactions", "Geographic anomaly"
        const an = await api.get('/admin/fraud/anomalies')
        setAnoms(an.data || [])
      } catch (_) {
        setAnoms([])
      }
      
      try {
        // AUDIT LOGS ENDPOINT
        // Returns: Array of AuditLog objects
        // Data structure: { id, userName, action, date }
        // Display: User name + Action performed + Date/time
        // Used for: Tracking all fraud actions and changes in "Audit Reports" tab
        // Actions tracked: Review, Block, Unblock, Delete, Export, etc.
        const au = await api.get('/admin/fraud/audit')
        setAudit(au.data || [])
      } catch (_) {
        setAudit([])
      }
      
      try {
        // TRANSACTIONS ENDPOINT
        // Returns: Array of Transaction objects with integrated fraud monitoring details
        // Data structure: {
        //   id,                       // Primary key
        //   externalId,               // Transaction ID (e.g., TXN20001)
        //   date,                     // Transaction date
        //   user: { name },           // Cardholder name
        //   merchant,                 // Merchant name (e.g., Amazon, Starbucks)
        //   country,                  // Country code (e.g., US, UK, DE, SG)
        //   amount,                   // Transaction amount with currency
        //   riskLevel,                // Risk classification: LOW, MEDIUM, HIGH
        //   status,                   // Transaction status: OK, REVIEW, BLOCKED
        //   fraudCheckScore,          // Fraud risk score 0-100
        //   fraudCheckDate,           // When fraud check was performed
        //   fraudCheckReason,         // Detailed findings from fraud check
        //   fraudCheckStatus          // PENDING/REVIEWED/APPROVED/REJECTED
        // }
        // Display: All fields in transaction monitoring table including fraud check data
        // Used for: Detailed transaction analysis with fraud risk scoring in "Transaction Monitoring" tab
        const t = await api.get('/admin/fraud/transactions')
        setTxns(t.data || [])
        setFilteredTxns(t.data || [])
      } catch (_) {
        setTxns([])
        setFilteredTxns([])
      }
    })()
  }, [])

  // ===== FILTERING EFFECT FOR TRANSACTIONS =====
  // This effect filters transactions based on search text, risk level, and status
  // ===== FILTERING EFFECT FOR TRANSACTIONS =====
  // This effect runs whenever search text or filters change
  // It filters the raw transactions array based on multiple criteria
  // Filtering happens CLIENT-SIDE for instant response (< 50ms)
  // Note: For 10k+ transactions, move filtering to backend/database
  useEffect(() => {
    let filtered = txns
    
    // SEARCH FILTER
    // Searches across multiple fields for keyword matching
    // User can search by:
    // - Transaction ID (externalId) e.g., "20001"
    // - Cardholder name (user.name) e.g., "John Doe"
    // - Merchant (merchant) e.g., "Amazon", "Starbucks"
    // - Country (country) e.g., "US", "UK", "DE", "SG"
    // - Amount (amount) e.g., "$129.99", "€545"
    if (searchText) {
      const search = searchText.toLowerCase()
      filtered = filtered.filter(t => 
        t.externalId.toLowerCase().includes(search) ||
        (t.user?.name || '').toLowerCase().includes(search) ||
        (t.merchant || '').toLowerCase().includes(search) ||
        (t.country || '').toLowerCase().includes(search) ||
        (t.amount || '').toLowerCase().includes(search)
      )
    }
    
    // RISK LEVEL FILTER
    // Filters transactions by fraud risk classification
    // Options:
    // - LOW: Legitimate transaction, confidence > 75%
    // - MEDIUM: Moderate risk, confidence 25-75%
    // - HIGH: High risk, confidence < 25%
    // Shows only matching transactions when filter is not 'All'
    if (riskFilter !== 'All') {
      filtered = filtered.filter(t => t.riskLevel === riskFilter)
    }
    
    // STATUS FILTER
    // Filters transactions by their current status
    // Options:
    // - OK: Transaction verified as legitimate
    // - REVIEW: Pending manual review by fraud analyst
    // - BLOCKED: Transaction rejected due to fraud risk
    // Shows only matching transactions when filter is not 'All'
    if (statusFilter !== 'All') {
      filtered = filtered.filter(t => t.status === statusFilter)
    }
    
    // Update the display with filtered results
    setFilteredTxns(filtered)
  }, [searchText, riskFilter, statusFilter, txns])

  // ===== ACTION HANDLERS =====
  // Handlers for Review, Block, and Export buttons
  
  /**
   * Handle Review button - Updates transaction status to REVIEW
   */
  const handleReview = async (transactionId) => {
    try {
      // In a real application, this would call a backend API to update the transaction
      // For now, we'll update the local state to show the action
      const updated = txns.map(t => 
        t.id === transactionId ? {...t, status: 'REVIEW'} : t
      )
      setTxns(updated)
      setFilteredTxns(updated.filter(t => {
        let match = true
        if (searchText) {
          const search = searchText.toLowerCase()
          match = t.externalId?.includes(search) || 
                  t.user?.name?.toLowerCase().includes(search) ||
                  t.merchant?.toLowerCase().includes(search) ||
                  t.country?.includes(search) ||
                  t.amount?.includes(search)
        }
        if (riskFilter !== 'All') match = match && t.riskLevel === riskFilter
        if (statusFilter !== 'All') match = match && t.status === statusFilter
        return match
      }))
      alert(`Transaction #${txns.find(t => t.id === transactionId)?.externalId} marked for REVIEW`)
    } catch (err) {
      console.error('Error marking transaction for review:', err)
      alert('Failed to mark transaction for review')
    }
  }

  /**
   * Handle Block button - Updates transaction status to BLOCKED
   */
  const handleBlock = async (transactionId) => {
    try {
      // In a real application, this would call a backend API to block the transaction
      const updated = txns.map(t => 
        t.id === transactionId ? {...t, status: 'BLOCKED'} : t
      )
      setTxns(updated)
      setFilteredTxns(updated.filter(t => {
        let match = true
        if (searchText) {
          const search = searchText.toLowerCase()
          match = t.externalId?.includes(search) || 
                  t.user?.name?.toLowerCase().includes(search) ||
                  t.merchant?.toLowerCase().includes(search) ||
                  t.country?.includes(search) ||
                  t.amount?.includes(search)
        }
        if (riskFilter !== 'All') match = match && t.riskLevel === riskFilter
        if (statusFilter !== 'All') match = match && t.status === statusFilter
        return match
      }))
      alert(`Transaction #${txns.find(t => t.id === transactionId)?.externalId} has been BLOCKED`)
    } catch (err) {
      console.error('Error blocking transaction:', err)
      alert('Failed to block transaction')
    }
  }

  /**
   * Handle Export CSV - Exports filtered transactions as CSV file
   */
  const handleExportCSV = () => {
    try {
      if (filteredTxns.length === 0) {
        alert('No transactions to export')
        return
      }

      // CSV headers
      const headers = ['ID', 'Date', 'Cardholder', 'Merchant', 'Country', 'Amount', 'Risk', 'Status']
      
      // CSV data rows
      const rows = filteredTxns.map(t => [
        t.externalId,
        t.date,
        t.user?.name || 'N/A',
        t.merchant,
        t.country,
        t.amount,
        t.riskLevel,
        t.status
      ])

      // Create CSV content
      let csv = headers.join(',') + '\n'
      rows.forEach(row => {
        csv += row.map(cell => `"${cell}"`).join(',') + '\n'
      })

      // Create blob and download
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      alert(`Exported ${filteredTxns.length} transactions to CSV`)
    } catch (err) {
      console.error('Error exporting CSV:', err)
      alert('Failed to export CSV')
    }
  }

  /**
   * Handle Export JSON - Exports filtered transactions as JSON file
   */
  const handleExportJSON = () => {
    try {
      if (filteredTxns.length === 0) {
        alert('No transactions to export')
        return
      }

      // Create JSON content
      const json = JSON.stringify(filteredTxns, null, 2)

      // Create blob and download
      const blob = new Blob([json], { type: 'application/json' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `transactions_${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      alert(`Exported ${filteredTxns.length} transactions to JSON`)
    } catch (err) {
      console.error('Error exporting JSON:', err)
      alert('Failed to export JSON')
    }
  }

  return (
    <div className="card">
      {/* ===== TAB SELECTOR ===== */}
      {/* Dropdown to switch between 4 different fraud monitoring views */}
      <div className="tabs">
        <select value={tab} onChange={e=>setTab(e.target.value)}>
          <option>Alerts</option>
          <option>Anomalies</option>
          <option>Transaction Monitoring</option>
          <option>Audit Reports</option>
        </select>
      </div>
      
      {/* ===== TAB 1: ALERTS ===== */}
      {/* 
        ALERTS TAB - Real-time Fraud Alerts
        
        PURPOSE: Display immediate fraud alerts that need urgent attention
        
        DISPLAYS:
        - Severity Badge: HIGH (red), MEDIUM (orange), LOW (yellow)
        - Alert Message: Description of the alert
        
        EXAMPLE DATA:
        - Severity: HIGH, Message: "Multiple failed transactions detected"
        - Severity: MEDIUM, Message: "Geographic anomaly detected for user"
        - Severity: LOW, Message: "Unusual transaction pattern"
        
        USER ACTION: Click on alert to investigate related transaction
      */}
      {tab==='Alerts' && (
        <div style={{marginTop:12}}>
          {alerts.length===0? (
            <p>No alerts found.</p>
          ): (
            <ul style={{listStyle:'none', paddingLeft:0}}>
              {alerts.map(x=> (
                <li key={x.id} style={{padding:'10px 8px', borderBottom:'1px solid #eee'}}>
                  {/* Severity badge - color coded by severity level */}
                  <span className="badge" style={{marginRight:8}}>
                    {x.severity}
                  </span>
                  {/* Alert message text */}
                  {x.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      
      {/* ===== TAB 2: ANOMALIES ===== */}
      {/* 
        ANOMALIES TAB - Detected Unusual Patterns
        
        PURPOSE: Show detected anomalies that indicate unusual behavior
        
        DISPLAYS:
        - Title: Name of the anomaly
        - Detail: Detailed description of what was detected
        
        EXAMPLE DATA:
        - Title: "Velocity Anomaly", Detail: "User made 5 transactions in 10 minutes"
        - Title: "Location Anomaly", Detail: "Transaction from different country in 2 hours"
        - Title: "Amount Anomaly", Detail: "10x higher than user's average transaction"
        
        USER ACTION: Review anomaly details to assess fraud risk
      */}
      {tab==='Anomalies' && (
        <div style={{marginTop:12}}>
          {anoms.length===0? (
            <p>No anomalies found.</p>
          ): (
            <ul style={{listStyle:'none', paddingLeft:0}}>
              {anoms.map(x=> (
                <li key={x.id} style={{padding:'10px 8px', borderBottom:'1px solid #eee'}}>
                  {/* Anomaly title in bold */}
                  <strong>{x.title}</strong>: {x.detail}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ===== TAB 3: FRAUD CHECKS ===== */}
      {/* 
        FRAUD CHECKS TAB - Transaction Risk Evaluation
        
        PURPOSE: Display fraud check evaluations with detailed risk scoring
        
        DISPLAYS:
        - Check ID: Unique identifier for the fraud check
        - Transaction ID: Reference to the transaction being evaluated
        - Risk Score: Numeric score 0-100 (higher = more suspicious)
        - Risk Level: HIGH/MEDIUM/LOW classification
        - Evaluation Date: When the fraud check was performed
        - Reason: Detailed explanation of risk factors detected
        - Status: PENDING/REVIEWED/APPROVED/REJECTED workflow status
        
        FILTERS:
        - Risk Level Filter: Show only HIGH/MEDIUM/LOW or all
        - Status Filter: Show only specific workflow status
        
        EXAMPLE DATA:
        - Check 1: Transaction 1, Risk Score 15.0, LOW, "No fraud indicators"
        - Check 4: Transaction 4, Risk Score 80.5, HIGH, "CryptoEx merchant + Geographic risk"
      */}
      
      {/* ===== TAB 2: TRANSACTION MONITORING ===== */}
      {/* 
        TRANSACTION MONITORING TAB - Detailed Transaction Analysis
        
        PURPOSE: Analyze individual transactions with fraud risk assessment
        
        DISPLAYS:
        - Search Bar: Multi-field search (ID, cardholder, merchant, country, amount)
        - Risk Filter: Drop-down (All, LOW, MEDIUM, HIGH)
        - Status Filter: Drop-down (All, OK, REVIEW, BLOCKED)
        - Transaction Table: Complete transaction details
        - Action Buttons: Review and Block actions for each transaction
        - Export Buttons: Export filtered results as CSV/JSON
        
        TABLE COLUMNS:
        1. ID (externalId) - Unique transaction identifier
        2. Date - Transaction date/time
        3. Cardholder (user.name) - Customer name
        4. Merchant - Merchant/vendor name
        5. Country - Country code where transaction occurred
        6. Amount - Transaction amount with currency
        7. Risk - Risk level (LOW/MEDIUM/HIGH)
        8. Status - Current status (OK/REVIEW/BLOCKED)
        9. Actions - Review/Block buttons
      */}
      {tab==='Transaction Monitoring' && (
        <div style={{marginTop:12}}>
          {/* FILTER CONTROLS SECTION */}
          <div className="flex" style={{marginBottom:10}}>
            {/* 
              SEARCH INPUT
              Real-time search across 5 fields with instant filtering
              User can search partial matches (case-insensitive)
            */}
            <input 
              className="input" 
              placeholder="Search by ID, cardholder, merchant, country, or amount ..." 
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            
            {/* 
              RISK LEVEL FILTER
              Shows only transactions matching selected risk level
              Options: All (no filter), LOW (< 25% fraud probability)
                       MEDIUM (25-75%), HIGH (> 75%)
            */}
            <select 
              className="input" 
              style={{maxWidth:160}}
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
            >
              <option>All</option>
              <option>LOW</option>
              <option>MEDIUM</option>
              <option>HIGH</option>
            </select>
            
            {/* 
              STATUS FILTER
              Shows only transactions matching selected status
              Options: All (no filter), OK (verified)
                       REVIEW (pending analyst review), BLOCKED (rejected)
            */}
            <select 
              className="input" 
              style={{maxWidth:160}}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option>All</option>
              <option>OK</option>
              <option>REVIEW</option>
              <option>BLOCKED</option>
            </select>
          </div>
          
          {/* TRANSACTION TABLE */}
          <table width="100%">
            <thead>
              <tr>
                {/* Transaction ID column - unique identifier */}
                <th>ID</th>
                {/* Transaction date/time column */}
                <th>Date</th>
                {/* Cardholder/Customer name column */}
                <th>Cardholder</th>
                {/* Merchant/Vendor name column */}
                <th>Merchant</th>
                {/* Country code where transaction occurred */}
                <th>Country</th>
                {/* Transaction amount with currency */}
                <th>Amount</th>
                {/* Fraud risk level: LOW, MEDIUM, HIGH */}
                <th>Risk</th>
                {/* Current transaction status: OK, REVIEW, BLOCKED */}
                <th>Status</th>
                {/* Action buttons for fraud analyst */}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* Map filtered transactions to table rows */}
              {filteredTxns.map(t=> (
                <tr key={t.id}>
                  {/* Display external transaction ID with # prefix */}
                  <td>#{t.externalId}</td>
                  {/* Display transaction date */}
                  <td>{t.date}</td>
                  {/* Display cardholder name from related User object */}
                  <td>{t.user?.name || 'N/A'}</td>
                  {/* Display merchant name */}
                  <td>{t.merchant}</td>
                  {/* Display country code */}
                  <td>{t.country}</td>
                  {/* Display amount with currency symbol */}
                  <td>{t.amount}</td>
                  {/* Display risk level */}
                  <td>{t.riskLevel}</td>
                  {/* Display current status */}
                  <td>{t.status}</td>
                  {/* Action buttons for fraud analyst */}
                  <td>
                    {/* Review button - marks transaction for manual review */}
                    <button className="button" onClick={() => handleReview(t.id)}>Review</button>
                    {/* Block button - blocks transaction to prevent fraud */}
                    <button className="button" style={{background:'#d00'}} onClick={() => handleBlock(t.id)}>Block</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {/* EXPORT SECTION */}
          <div className="flex" style={{marginTop:10}}>
            {/* CSV Export - Exports filtered transactions as CSV file for analysis */}
            <button className="button" onClick={handleExportCSV}>Export CSV</button>
            {/* JSON Export - Exports filtered transactions as JSON for API integration */}
            <button className="button" onClick={handleExportJSON}>Export JSON</button>
          </div>
        </div>
      )}
      
      {/* ===== TAB 4: AUDIT REPORTS ===== */}
      {/* 
        AUDIT REPORTS TAB - Historical Audit Log
        
        PURPOSE: Track all actions taken on fraud monitoring
        
        DISPLAYS:
        - User Name: Admin who performed the action (extracted from email)
        - Action: What action was performed (Review, Block, Unblock, Export, etc.)
        - Date: When the action was performed
        
        EXAMPLE DATA:
        - User: admin, Action: "Reviewed transaction 20001", Date: 2026-01-27
        - User: admin, Action: "Blocked transaction 20004", Date: 2026-01-27
        
        USER ACTION: Review audit trail for compliance and accountability
      */}
      {tab==='Audit Reports' && (
        <div style={{marginTop:12}}>
          <h4>Audit Log</h4>
          {audit.length===0? (
            <p>No audit entries found.</p>
          ): (
            <ul style={{listStyle:'none', paddingLeft:0}}>
              {audit.map(x=> {
                // Extract username from email (part before @)
                const username = x.userName?.includes('@') ? x.userName.split('@')[0] : x.userName
                return (
                  <li key={x.id} style={{padding:'10px 8px', borderBottom:'1px solid #eee'}}>
                    {/* User name — Action performed — Date */}
                    <strong style={{color:'#0066cc'}}>{username}</strong> — {x.action} <span style={{color:'#999', fontSize:'0.9em'}}>({x.date})</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
