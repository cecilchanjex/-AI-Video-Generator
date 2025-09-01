import os
import time
import threading
import logging
import requests
from app import db
from models import Video
from flask_socketio import SocketIO

class VideoService:
    def __init__(self):
        self.runway_api_key = os.getenv('RUNWAY_API_KEY', 'your-runway-api-key')
        self.api_base_url = 'https://api.runwayml.com/v1'
        
    def generate_video_async(self, video_id, socketio):
        """Start video generation in a background thread"""
        thread = threading.Thread(target=self._generate_video, args=(video_id, socketio))
        thread.daemon = True
        thread.start()
    
    def _generate_video(self, video_id, socketio):
        """Generate video using AI service"""
        try:
            video = Video.query.get(video_id)
            if not video:
                logging.error(f"Video {video_id} not found")
                return
            
            # Update status to generating
            video.status = 'generating'
            video.progress = 0
            db.session.commit()
            
            # Emit initial progress
            socketio.emit('video_progress', {
                'video_id': video_id,
                'progress': 0,
                'status': 'generating',
                'message': 'Starting video generation...'
            })
            
            # Simulate AI video generation process
            # In production, replace this with actual API calls to Runway ML or similar service
            total_steps = 10
            for step in range(total_steps + 1):
                time.sleep(2)  # Simulate processing time
                
                progress = int((step / total_steps) * 100)
                video.progress = progress
                db.session.commit()
                
                messages = [
                    'Initializing AI model...',
                    'Processing text prompt...',
                    'Generating keyframes...',
                    'Creating motion sequences...',
                    'Rendering frame 1-25%...',
                    'Rendering frame 26-50%...',
                    'Rendering frame 51-75%...',
                    'Rendering frame 76-100%...',
                    'Post-processing effects...',
                    'Finalizing video...',
                    'Video generation complete!'
                ]
                
                message = messages[min(step, len(messages) - 1)]
                
                socketio.emit('video_progress', {
                    'video_id': video_id,
                    'progress': progress,
                    'status': 'generating',
                    'message': message
                })
                
                if step == total_steps:
                    break
            
            # Create dummy video file (in production, this would be the actual generated video)
            os.makedirs('generated_videos', exist_ok=True)
            video_path = f'generated_videos/video_{video_id}.mp4'
            
            # Create a placeholder file (in production, save the actual generated video)
            with open(video_path, 'w') as f:
                f.write(f"Video generated for prompt: {video.prompt}")
            
            # Update video record
            video.status = 'completed'
            video.progress = 100
            video.file_path = video_path
            video.completed_at = db.func.now()
            db.session.commit()
            
            # Emit completion
            socketio.emit('video_complete', {
                'video_id': video_id,
                'progress': 100,
                'status': 'completed',
                'message': 'Video generation completed successfully!',
                'download_url': f'/download/{video_id}'
            })
            
        except Exception as e:
            logging.error(f"Error generating video {video_id}: {e}")
            
            # Update video with error
            video = Video.query.get(video_id)
            if video:
                video.status = 'failed'
                video.error_message = str(e)
                db.session.commit()
                
                socketio.emit('video_error', {
                    'video_id': video_id,
                    'status': 'failed',
                    'message': f'Video generation failed: {str(e)}'
                })
    
    def _call_runway_api(self, prompt, duration, fps, quality):
        """Call Runway ML API for video generation"""
        try:
            headers = {
                'Authorization': f'Bearer {self.runway_api_key}',
                'Content-Type': 'application/json'
            }
            
            data = {
                'text_prompt': prompt,
                'duration': duration,
                'fps': fps,
                'resolution': quality,
                'model': 'gen2'
            }
            
            response = requests.post(
                f'{self.api_base_url}/generate',
                headers=headers,
                json=data,
                timeout=30
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                raise Exception(f"API call failed: {response.status_code} - {response.text}")
                
        except Exception as e:
            logging.error(f"Runway API error: {e}")
            raise e
