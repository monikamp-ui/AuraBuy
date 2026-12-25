from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None:
        if isinstance(response.data, dict):
            # Preserve existing detail or flatten cleanly for frontend
            if "detail" not in response.data:
                first_key = next(iter(response.data), None)
                if first_key:
                    val = response.data[first_key]
                    msg = val[0] if isinstance(val, list) and val else str(val)
                    response.data = {
                        "detail": f"{first_key.replace('_', ' ').capitalize()}: {msg}"
                        if first_key not in ("non_field_errors", "error")
                        else str(msg),
                        "errors": response.data,
                    }
        elif isinstance(response.data, list) and response.data:
            response.data = {"detail": str(response.data[0]), "errors": response.data}
    return response
