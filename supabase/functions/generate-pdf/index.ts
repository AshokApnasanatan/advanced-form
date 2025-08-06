import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface RequestBody {
  productId: string
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { productId }: RequestBody = await req.json()

    if (!productId) {
      return new Response(
        JSON.stringify({ error: 'Product ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Fetch product data
    const { data: product, error: productError } = await supabaseClient
      .from('products')
      .select(`
        *,
        companies (
          name,
          email
        )
      `)
      .eq('id', productId)
      .single()

    if (productError || !product) {
      return new Response(
        JSON.stringify({ error: 'Product not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Fetch questions for reference
    const { data: questions, error: questionsError } = await supabaseClient
      .from('questions')
      .select('*')
      .order('step, order_index')

    if (questionsError) {
      return new Response(
        JSON.stringify({ error: 'Failed to fetch questions' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Generate HTML for PDF
    const htmlContent = generatePDFHTML(product, questions || [])

    // Convert HTML to PDF using a simple approach
    // In a production environment, you'd use a proper PDF library
    const pdfData = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Product Submission Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
          .header { text-align: center; border-bottom: 2px solid #3B82F6; padding-bottom: 20px; margin-bottom: 30px; }
          .company-info { background: #F3F4F6; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
          .section { margin-bottom: 25px; }
          .section-title { color: #3B82F6; font-size: 18px; font-weight: bold; border-bottom: 1px solid #E5E7EB; padding-bottom: 5px; margin-bottom: 15px; }
          .field { margin-bottom: 15px; }
          .field-label { font-weight: bold; color: #374151; }
          .field-value { color: #6B7280; margin-top: 5px; }
          .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
          .status-submitted { background: #DBEAFE; color: #1E40AF; }
          .footer { margin-top: 50px; text-align: center; color: #9CA3AF; font-size: 12px; }
        </style>
      </head>
      <body>
        ${htmlContent}
      </body>
      </html>
    `

    // Store report record
    const { error: reportError } = await supabaseClient
      .from('reports')
      .insert({
        product_id: productId,
        company_id: product.company_id,
        report_url: `data:text/html;base64,${btoa(pdfData)}`
      })

    if (reportError) {
      console.error('Error storing report:', reportError)
    }

    return new Response(pdfData, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/html',
        'Content-Disposition': `attachment; filename="product-report-${productId}.html"`
      }
    })

  } catch (error) {
    console.error('Error generating PDF:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function generatePDFHTML(product: any, questions: any[]): string {
  const company = product.companies
  const responses = product.form_responses || {}
  
  // Create a map of question ID to question for easy lookup
  const questionMap = new Map()
  questions.forEach(q => {
    questionMap.set(q.id, q)
  })

  const formatValue = (value: any): string => {
    if (Array.isArray(value)) {
      return value.join(', ')
    }
    return value?.toString() || 'Not provided'
  }

  let sectionsHTML = ''
  
  // Group responses by step
  const stepGroups: Record<number, any[]> = {}
  
  Object.entries(responses).forEach(([questionId, value]) => {
    const question = questionMap.get(questionId)
    if (question) {
      if (!stepGroups[question.step]) {
        stepGroups[question.step] = []
      }
      stepGroups[question.step].push({ question, value })
    }
  })

  const stepTitles = ['', 'Basic Information', 'Technical Specifications', 'Business Information', 'Additional Details']

  Object.keys(stepGroups).sort((a, b) => parseInt(a) - parseInt(b)).forEach(stepNum => {
    const step = parseInt(stepNum)
    const stepData = stepGroups[step]
    
    sectionsHTML += `
      <div class="section">
        <h2 class="section-title">${stepTitles[step] || `Step ${step}`}</h2>
        ${stepData.map(({ question, value }) => `
          <div class="field">
            <div class="field-label">${question.question_text}</div>
            <div class="field-value">${formatValue(value)}</div>
          </div>
        `).join('')}
      </div>
    `
  })

  return `
    <div class="header">
      <h1>Product Submission Report</h1>
      <p>Generated on ${new Date().toLocaleDateString()}</p>
    </div>

    <div class="company-info">
      <h2>Company Information</h2>
      <div class="field">
        <div class="field-label">Company Name</div>
        <div class="field-value">${company?.name || 'Unknown'}</div>
      </div>
      <div class="field">
        <div class="field-label">Email</div>
        <div class="field-value">${company?.email || 'Unknown'}</div>
      </div>
    </div>

    <div class="section">
      <h2 class="section-title">Product Overview</h2>
      <div class="field">
        <div class="field-label">Product Name</div>
        <div class="field-value">${product.name}</div>
      </div>
      <div class="field">
        <div class="field-label">Category</div>
        <div class="field-value">${product.category}</div>
      </div>
      <div class="field">
        <div class="field-label">Status</div>
        <div class="field-value">
          <span class="status-badge status-${product.status}">${product.status}</span>
        </div>
      </div>
      <div class="field">
        <div class="field-label">Submitted Date</div>
        <div class="field-value">${new Date(product.submitted_at).toLocaleDateString()}</div>
      </div>
    </div>

    ${sectionsHTML}

    <div class="footer">
      <p>This report was automatically generated by FormFlow Pro</p>
      <p>Report ID: ${product.id}</p>
    </div>
  `
}