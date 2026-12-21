import axios from 'axios';
import { GoogleAuth } from 'google-auth-library';

export interface FcmSendPayload {
    tokens: string[];
    title: string;
    body: string;
    data?: Record<string, string>;
}

export interface FcmSendResult {
    configured: boolean;
    mode: 'http_v1' | 'legacy' | 'none';
    sentCount: number;
    deliveredCount: number;
    failedCount: number;
    failureReason: string;
}

function getServiceAccountConfig(): {
    projectId: string;
    clientEmail: string;
    privateKey: string;
} | null {
    const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (rawJson) {
        try {
            const parsed = JSON.parse(rawJson);
            if (parsed.project_id && parsed.client_email && parsed.private_key) {
                return {
                    projectId: parsed.project_id,
                    clientEmail: parsed.client_email,
                    privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
                };
            }
        } catch (err) {
            console.error('Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err);
        }
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY;
    if (projectId && clientEmail && privateKey) {
        return {
            projectId,
            clientEmail,
            privateKey: privateKey.replace(/\\n/g, '\n'),
        };
    }

    return null;
}

export function getFcmStatus(): { configured: boolean; mode: 'http_v1' | 'legacy' | 'none' } {
    if (getServiceAccountConfig()) return { configured: true, mode: 'http_v1' };
    if (process.env.FCM_SERVER_KEY) return { configured: true, mode: 'legacy' };
    return { configured: false, mode: 'none' };
}

export async function sendFcmNotification(payload: FcmSendPayload): Promise<FcmSendResult> {
    const { tokens, title, body, data = {} } = payload;
    const sa = getServiceAccountConfig();

    if (sa) {
        try {
            const auth = new GoogleAuth({
                credentials: {
                    client_email: sa.clientEmail,
                    private_key: sa.privateKey,
                },
                scopes: ['https://www.googleapis.com/auth/firebase.messaging'],
            });
            const client = await auth.getClient();
            const tokenRes = await client.getAccessToken();
            const accessToken = tokenRes.token;
            if (!accessToken) {
                throw new Error('Failed to obtain OAuth2 access token for FCM v1');
            }

            const endpoint = `https://fcm.googleapis.com/v1/projects/${sa.projectId}/messages:send`;
            let deliveredCount = 0;
            let failedCount = 0;
            let lastErr = '';

            // Send in batches of 20 concurrent requests
            const batchSize = 20;
            for (let i = 0; i < tokens.length; i += batchSize) {
                const slice = tokens.slice(i, i + batchSize);
                const results = await Promise.allSettled(
                    slice.map((token) =>
                        axios.post(
                            endpoint,
                            {
                                message: {
                                    token,
                                    notification: { title, body },
                                    data,
                                    android: {
                                        priority: 'high',
                                        notification: { channel_id: 'weekendtravellers_default' },
                                    },
                                },
                            },
                            {
                                headers: {
                                    Authorization: `Bearer ${accessToken}`,
                                    'Content-Type': 'application/json',
                                },
                                timeout: 10000,
                            }
                        )
                    )
                );

                for (const r of results) {
                    if (r.status === 'fulfilled') {
                        deliveredCount++;
                    } else {
                        failedCount++;
                        lastErr = (r.reason as any)?.response?.data?.error?.message || (r.reason as any)?.message || 'FCM v1 send error';
                    }
                }
            }

            return {
                configured: true,
                mode: 'http_v1',
                sentCount: tokens.length,
                deliveredCount,
                failedCount,
                failureReason: deliveredCount === 0 && lastErr ? lastErr : '',
            };
        } catch (err: any) {
            return {
                configured: true,
                mode: 'http_v1',
                sentCount: tokens.length,
                deliveredCount: 0,
                failedCount: tokens.length,
                failureReason: err?.message || 'FCM v1 authentication/dispatch failed',
            };
        }
    }

    if (process.env.FCM_SERVER_KEY) {
        try {
            const fcmRes = await axios.post(
                'https://fcm.googleapis.com/fcm/send',
                {
                    registration_ids: tokens.slice(0, 1000),
                    notification: { title, body },
                    data,
                },
                {
                    headers: {
                        Authorization: `key=${process.env.FCM_SERVER_KEY}`,
                        'Content-Type': 'application/json',
                    },
                    timeout: 10000,
                }
            );
            const fcmData = fcmRes.data as any;
            return {
                configured: true,
                mode: 'legacy',
                sentCount: tokens.length,
                deliveredCount: Number(fcmData?.success || 0),
                failedCount: Number(fcmData?.failure || 0),
                failureReason: '',
            };
        } catch (err: any) {
            return {
                configured: true,
                mode: 'legacy',
                sentCount: tokens.length,
                deliveredCount: 0,
                failedCount: tokens.length,
                failureReason: err?.message || 'Legacy FCM dispatch failed',
            };
        }
    }

    return {
        configured: false,
        mode: 'none',
        sentCount: 0,
        deliveredCount: 0,
        failedCount: 0,
        failureReason:
            'Firebase Cloud Messaging credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON (recommended for FCM HTTP v1) or FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY on the backend.',
    };
}
