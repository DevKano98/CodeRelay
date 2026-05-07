const axios = require('axios');

class SphereEngineService {
  constructor() {
    this.apiUrl = process.env.SPHERE_ENGINE_URL;
    this.accessToken = process.env.SPHERE_ENGINE_ACCESS_TOKEN;
    this.timeout = 10000; // 10 seconds timeout
  }

  async getApiUrl() {
    if (!this.apiUrl || !this.accessToken) {
      throw new Error('Sphere Engine not configured. Please Set SPHERE_ENGINE_URL and SPHERE_ENGINE_ACCESS_TOKEN');
    }
    return {
      baseUrl: this.apiUrl,
      endpoint: `/api/v4`,
      url: `${this.apiUrl}/api/v4`,
      headers: {
        'Content-Type': 'application/json'
      }
    };
  }

  // Test connection
  async test() {
    const { url, headers } = await this.getApiUrl();
    try {
      const response = await axios.get(`${url}/test`, {
        headers,
        params: { access_token: this.accessToken },
        timeout: this.timeout
      });
      return { connected: true, message: response.data.message };
    } catch (error) {
      return { connected: false, error: error.message };
    }
  }

  // Get available compilers
  async getCompilers() {
    const { url, headers } = await this.getApiUrl();
    try {
      const response = await axios.get(`${url}/compilers`, {
        headers,
        params: { access_token: this.accessToken }
      });
      return response.data.items;
    } catch (error) {
      console.error('Sphere Engine Error:', error.message);
      throw error;
    }
  }

  // Execute code
  async executeCode({ source, language, input, expectedOutput }) {
    const { url, headers } = await this.getApiUrl();
    
    const payload = {
      source: source,
      language: parseInt(language),
      input: input || ''
    };

    try {
      // Create submission
      const createResponse = await axios.post(`${url}/submissions`, payload, {
        headers,
        params: { access_token: this.accessToken }
      });

      const submissionId = createResponse.data.id;

      // Poll for completion (max 10 polls)
      let attempts = 0;
      let submissionData;

      while (attempts < 10) {
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 1500)); // Wait 1.5 seconds

        submissionData = await this.getSubmission(submissionId);
        
        if (submissionData.executing === false) {
          break;
        }
      }

      // Check if execution completed
      if (submissionData.executing === true) {
        throw new Error('Execution timeout');
      }

      return {
        success: submissionData.status.name === 'success',
        status: submissionData.status.name,
        stdout: submissionData.output || '',
        stderr: submissionData.errors || '',
        time: submissionData.time,
        memory: submissionData.memory,
        exitCode: submissionData.exit_code
      };

    } catch (error) {
      console.error('Sphere Engine Execution Error:', error.message);
      if (error.response?.data) {
        console.error('Error Details:', error.response.data);
      }
      throw error;
    }
  }

  // Get submission details
  async getSubmission(id) {
    const { url, headers } = await this.getApiUrl();
    const response = await axios.get(`${url}/submissions/${id}`, {
      headers,
      params: { access_token: this.accessToken }
    });
    return response.data;
  }

  // Submit code with polling (simpler version)
  async submitWithPolling({ source, language, input, expectedOutput }) {
    const { url, headers } = await this.getApiUrl();

    // Create submission
    const createResponse = await axios.post(`${url}/submissions`, {
      source: source,
      language: parseInt(language),
      input: input || ''
    }, {
      headers,
      params: { access_token: this.accessToken }
    });

    const submissionId = createResponse.data.id;

    // Wait and poll
    await new Promise(resolve => setTimeout(resolve, 3000)); // Initial wait

    // Poll up to 8 times
    for (let i = 0; i < 8; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const statusResponse = await axios.get(`${url}/submissions/${submissionId}`, {
        headers,
        params: { access_token: this.accessToken }
      });

      const data = statusResponse.data;

      if (data.executing === false) {
        // Execution completed
        const success = data.status.name === 'success';
        const passed = success || (data.output && this.checkOutput(data.output, expectedOutput));
        
        return {
          success: passed,
          status: data.status.name,
          stdout: data.output || '',
          stderr: data.errors || '',
          time: data.time,
          memory: data.memory,
          exitCode: data.exit_code
        };
      }
    }

    throw new Error('Code execution timed out');
  }

  // Helper: Check if output matches expected
  checkOutput(output, expected) {
    if (!expected) return true;
    const outputTrimmed = output?.trim();
    const expectedTrimmed = expected?.trim();
    return outputTrimmed === expectedTrimmed;
  }
}

module.exports = new SphereEngineService();
