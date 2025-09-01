import os
import logging
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

class YouTubeService:
    def __init__(self):
        self.api_key = os.getenv('YOUTUBE_API_KEY', 'your-youtube-api-key')
        self.target_channel_id = 'UC123456789'  # This should be the actual channel ID for @mortviews12
        
    def verify_subscription(self, user_channel_url):
        """
        Verify if a user is subscribed to the target channel
        Note: Due to YouTube API limitations, this is a simplified implementation
        In production, you would need OAuth2 flow to check user's subscriptions
        """
        try:
            # Extract channel ID from URL
            user_channel_id = self._extract_channel_id(user_channel_url)
            if not user_channel_id:
                return False
            
            # For now, we'll simulate subscription verification
            # In a real implementation, you would use OAuth2 to access user's subscription data
            youtube = build('youtube', 'v3', developerKey=self.api_key)
            
            # Check if the channel exists and is valid
            response = youtube.channels().list(
                part='snippet',
                id=user_channel_id
            ).execute()
            
            if response['items']:
                # For demo purposes, we'll return True if the channel exists
                # In production, implement proper OAuth2 subscription checking
                logging.info(f"Channel {user_channel_id} exists, assuming subscription")
                return True
            
            return False
            
        except HttpError as e:
            logging.error(f"YouTube API error: {e}")
            return False
        except Exception as e:
            logging.error(f"Error verifying subscription: {e}")
            return False
    
    def _extract_channel_id(self, channel_url):
        """Extract channel ID from various YouTube URL formats"""
        try:
            if '@' in channel_url:
                # Handle @username format
                username = channel_url.split('@')[1].split('/')[0]
                return self._get_channel_id_by_username(username)
            elif 'channel/' in channel_url:
                # Direct channel ID
                return channel_url.split('channel/')[1].split('/')[0]
            elif 'c/' in channel_url:
                # Custom channel URL
                custom_name = channel_url.split('c/')[1].split('/')[0]
                return self._get_channel_id_by_custom_name(custom_name)
            
            return None
        except Exception as e:
            logging.error(f"Error extracting channel ID: {e}")
            return None
    
    def _get_channel_id_by_username(self, username):
        """Get channel ID by username"""
        try:
            youtube = build('youtube', 'v3', developerKey=self.api_key)
            response = youtube.search().list(
                part='snippet',
                q=username,
                type='channel',
                maxResults=1
            ).execute()
            
            if response['items']:
                return response['items'][0]['snippet']['channelId']
            
            return None
        except Exception as e:
            logging.error(f"Error getting channel ID by username: {e}")
            return None
    
    def _get_channel_id_by_custom_name(self, custom_name):
        """Get channel ID by custom name"""
        try:
            youtube = build('youtube', 'v3', developerKey=self.api_key)
            response = youtube.channels().list(
                part='snippet',
                forUsername=custom_name
            ).execute()
            
            if response['items']:
                return response['items'][0]['id']
            
            return None
        except Exception as e:
            logging.error(f"Error getting channel ID by custom name: {e}")
            return None
