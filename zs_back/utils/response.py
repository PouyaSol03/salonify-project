from rest_framework.response import Response
from rest_framework import status as http_status

class CustomResponse(Response):
    """
    Wraps a DRF Response so that:
    - 'message' and 'error' are top-level
    - all other fields go under 'data'
    """

    def __init__(self, result=None, **kwargs):
        # Ensure result is a dict
        result = result or {}
        if not isinstance(result, dict):
            result = {'data': result}

        # Extract message and error
        message = kwargs.pop('message', result.pop('message', 'Success'))
        error = kwargs.pop('error', result.pop('error', None))

        # Extract status code (default 200)
        status_code = kwargs.pop('status', http_status.HTTP_200_OK)

        # Prepare data: everything except message/error
        data = {k: v for k, v in result.items() if k not in ('success', 'message', 'error')}
        data.update(kwargs)  # include extra kwargs if provided

        response_data = {
            'success': error is None,
            'message': message,
            'error': error,
            'data': data or {}
        }

        super().__init__(data=response_data, status=status_code)


class ResponseMixin:
    """Mixin to quickly return custom response"""
    def custom_response(self, result=None, **kwargs):
        return CustomResponse(result=result, **kwargs)
